
"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();

      const { error: loginError } =
        await supabase.auth.signInWithPassword({
          email,
          password,
        });

      if (loginError) {
        setError("Email ou mot de passe incorrect.");
        return;
      }

      const response = await fetch("/api/admin/check");

      if (!response.ok) {
        await supabase.auth.signOut();
        setError("Ce compte n'a pas les droits administrateur.");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Connexion impossible. Vérifie la configuration Supabase.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F5F0] px-5 text-[#191919]">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-md border border-[#D8D0C4] bg-white p-8"
      >
        <p className="text-xs uppercase tracking-[0.25em]">
          CLOTHING BY ASMA
        </p>

        <h1 className="mt-5 text-3xl font-semibold">
          Espace admin
        </h1>

        <p className="mt-2 text-sm text-[#191919]/60">
          Connecte-toi pour gérer ta boutique.
        </p>

        <label className="mt-8 block text-sm">Adresse e-mail</label>
        <input
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="mt-2 w-full border border-[#D8D0C4] bg-transparent p-3 outline-none focus:border-[#8C3F32]"
        />

        <label className="mt-5 block text-sm">Mot de passe</label>
        <input
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-2 w-full border border-[#D8D0C4] bg-transparent p-3 outline-none focus:border-[#8C3F32]"
        />

        {error && (
          <p role="alert" className="mt-4 text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full bg-[#191919] p-3 text-white disabled:opacity-60"
        >
          {loading ? "Connexion..." : "Se connecter"}
        </button>
      </form>
    </main>
  );
}
