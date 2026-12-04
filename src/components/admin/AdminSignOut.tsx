"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase";

export function AdminSignOut() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          const supabase = createSupabaseBrowserClient();
          await supabase.auth.signOut();
          router.replace("/admin/login");
          router.refresh();
        } finally {
          setBusy(false);
        }
      }}
      className="border border-[#191919] px-4 py-3 text-sm disabled:opacity-60"
    >
      {busy ? "Déconnexion…" : "Se déconnecter"}
    </button>
  );
}
