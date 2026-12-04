type KonnectConfig = {
  apiBaseUrl: string;
  apiKey: string;
  receiverWalletId: string;
  siteUrl: string;
};

export type KonnectPayment = {
  id?: string;
  status?: string;
  orderId?: string;
  amount?: number;
  reachedAmount?: number;
  token?: string;
  expirationDate?: string;
};

function getConfig(): KonnectConfig {
  const apiKey = process.env.KONNECT_API_KEY;
  const receiverWalletId = process.env.KONNECT_RECEIVER_WALLET_ID;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const cleanupSecret = process.env.PAYMENT_CLEANUP_SECRET;
  const configuredApiBaseUrl = process.env.KONNECT_API_BASE_URL?.trim();
  const apiBaseUrl = (configuredApiBaseUrl || "https://api.sandbox.konnect.network/api/v2").replace(/\/+$/, "");
  const parsedApiBaseUrl = new URL(apiBaseUrl);

  if (parsedApiBaseUrl.protocol !== "https:" || parsedApiBaseUrl.username || parsedApiBaseUrl.password) {
    throw new Error("KONNECT_API_BASE_URL doit être une URL HTTPS valide.");
  }
  if (process.env.NODE_ENV === "production" && apiBaseUrl !== "https://api.konnect.network/api/v2") {
    throw new Error("En production, KONNECT_API_BASE_URL doit cibler l’API Konnect de production.");
  }

  if (!apiKey || !receiverWalletId || !siteUrl || !cleanupSecret || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("La configuration du paiement Konnect est incomplète.");
  }

  const parsedSiteUrl = new URL(siteUrl);
  if (parsedSiteUrl.protocol !== "https:" && parsedSiteUrl.hostname !== "localhost") {
    throw new Error("NEXT_PUBLIC_SITE_URL doit utiliser HTTPS en production.");
  }

  return { apiBaseUrl, apiKey, receiverWalletId, siteUrl: parsedSiteUrl.origin };
}

export function isKonnectConfigured() {
  try {
    getConfig();
    return true;
  } catch {
    return false;
  }
}

export async function createKonnectPayment(input: {
  orderId: string;
  reference: string;
  amountTnd: number;
  customer: { name: string; phone: string; email: string };
}) {
  const config = getConfig();
  const nameParts = input.customer.name.trim().split(/\s+/);
  const firstName = nameParts.shift() || input.customer.name;
  const lastName = nameParts.join(" ") || firstName;
  const response = await fetch(`${config.apiBaseUrl}/payments/init-payment`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": config.apiKey },
    body: JSON.stringify({
      receiverWalletId: config.receiverWalletId,
      token: "TND",
      amount: Math.round(input.amountTnd * 1000),
      type: "immediate",
      description: `Commande Clothing by Asma ${input.reference}`,
      acceptedPaymentMethods: ["wallet", "bank_card", "e-DINAR"],
      lifespan: 30,
      checkoutForm: false,
      addPaymentFeesToAmount: false,
      firstName,
      lastName,
      phoneNumber: input.customer.phone,
      ...(input.customer.email ? { email: input.customer.email } : {}),
      orderId: input.orderId,
      webhook: `${config.siteUrl}/api/payments/konnect/webhook`,
      successUrl: `${config.siteUrl}/commande/confirmation?reference=${encodeURIComponent(input.reference)}&method=konnect`,
      failUrl: `${config.siteUrl}/commande/confirmation?reference=${encodeURIComponent(input.reference)}&method=konnect&result=failed`,
      theme: "light",
    }),
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null) as { payUrl?: unknown; paymentRef?: unknown } | null;
  if (!response.ok || typeof payload?.payUrl !== "string" || typeof payload.paymentRef !== "string") {
    throw new Error("Konnect n’a pas pu créer le lien de paiement.");
  }

  const payUrl = new URL(payload.payUrl);
  if (payUrl.protocol !== "https:" || (payUrl.hostname !== "konnect.network" && !payUrl.hostname.endsWith(".konnect.network"))) {
    throw new Error("Konnect a retourné une URL de paiement invalide.");
  }

  return { paymentUrl: payUrl.toString(), paymentReference: payload.paymentRef };
}

export async function getKonnectPayment(paymentReference: string) {
  const config = getConfig();
  const response = await fetch(`${config.apiBaseUrl}/payments/${encodeURIComponent(paymentReference)}`, {
    headers: { "x-api-key": config.apiKey },
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null) as { payment?: KonnectPayment } | null;
  if (!response.ok || !payload?.payment) {
    throw new Error("Impossible de vérifier le paiement auprès de Konnect.");
  }
  return payload.payment;
}
