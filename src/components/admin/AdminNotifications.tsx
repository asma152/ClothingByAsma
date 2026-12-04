"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type NotificationCounts = { newQuotes: number; newOrders: number; newMessages: number; lowStock: number };

export function AdminNotifications() {
  const pathname = usePathname();
  const router = useRouter();
  const [notice, setNotice] = useState<{ message: string; href: string } | null>(null);
  const previousCounts = useRef<NotificationCounts | null>(null);

  useEffect(() => {
    if (pathname === "/admin/login") return;
    let active = true;

    async function refresh() {
      try {
        const response = await fetch("/api/admin/notifications", { cache: "no-store" });
        if (!response.ok) return;
        const next = await response.json() as NotificationCounts;
        if (!active) return;
        const previous = previousCounts.current;
        if (previous && next.newOrders > previous.newOrders) {
          setNotice({ message: "Nouvelle commande reçue · ouvre les commandes", href: "/admin/commandes#new-orders" });
          router.refresh();
        } else if (previous && next.newMessages > previous.newMessages) {
          setNotice({ message: "Nouveau message ou réclamation reçu · ouvre la boîte de réception", href: "/admin/messages" });
          router.refresh();
        } else if (previous && next.newQuotes > previous.newQuotes) {
          setNotice({ message: "Nouvelle demande de personnalisation reçue · ouvre l’atelier", href: "/admin/devis" });
        } else if (previous && next.lowStock > previous.lowStock) {
          setNotice({ message: "Une variante vient de passer en stock faible.", href: "/admin/produits" });
          router.refresh();
        }
        previousCounts.current = next;
      } catch {
        // The notification badge retries at the next polling interval.
      }
    }

    void refresh();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 3_000);
    return () => { active = false; window.clearInterval(timer); };
  }, [pathname, router]);

  if (pathname === "/admin/login") return null;
  return (
    notice && <div role="status" className="fixed bottom-5 right-5 z-50 flex max-w-[calc(100vw-2.5rem)] items-center gap-4 border border-[#D8D0C4] bg-white px-5 py-4 text-base shadow-xl sm:bottom-7 sm:right-7">
      <Link href={notice.href} className="font-medium underline underline-offset-4">{notice.message}</Link>
      <button type="button" aria-label="Fermer la notification" onClick={() => setNotice(null)} className="text-xl">×</button>
    </div>
  );
}
