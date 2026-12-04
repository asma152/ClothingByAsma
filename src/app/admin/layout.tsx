import type { ReactNode } from "react";
import { Suspense } from "react";
import { AdminNotifications } from "@/components/admin/AdminNotifications";
import { StorePageNavigation } from "@/components/store/StorePageNavigation";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <><StorePageNavigation locale="fr" /><Suspense fallback={<div className="min-h-screen bg-[#f2f0e9]" aria-label="Chargement de l’administration" />}>{children}</Suspense><Suspense fallback={null}><AdminNotifications /></Suspense></>;
}
