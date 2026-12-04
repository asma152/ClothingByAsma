type StoreAlert = {
  subject: string;
  title: string;
  details: string[];
  adminPath: string;
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}

export async function sendStoreAlert(alert: StoreAlert) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const recipient = process.env.STORE_ALERT_EMAIL?.trim();
  const sender = process.env.STORE_ALERT_FROM_EMAIL?.trim();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!apiKey || !recipient || !sender || !siteUrl) return;

  const details = alert.details.map((detail) => `<li style="margin:8px 0">${escapeHtml(detail)}</li>`).join("");
  try {
    const adminUrl = new URL(alert.adminPath, siteUrl).toString();
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: sender,
        to: [recipient],
        subject: alert.subject,
        text: `${alert.title}\n${alert.details.join("\n")}\nOuvrir l’administration : ${adminUrl}`,
        html: `<div style="font-family:Arial,sans-serif;color:#191919;max-width:600px"><p style="color:#8C3F32;font-size:12px;letter-spacing:2px">CLOTHING BY ASMA</p><h1 style="font-size:24px">${escapeHtml(alert.title)}</h1><ul style="padding-left:20px">${details}</ul><p style="margin-top:24px"><a href="${escapeHtml(adminUrl)}" style="background:#26372f;color:#fff;padding:12px 18px;text-decoration:none">Ouvrir l’administration</a></p></div>`,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      const providerError = await response.text();
      console.error("Store alert email failed:", response.status, providerError.slice(0, 300));
    }
  } catch (error) {
    console.error("Store alert email failed:", error instanceof Error ? error.message : "unknown error");
  }
}
