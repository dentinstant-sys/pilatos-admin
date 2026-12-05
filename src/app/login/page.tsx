"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setLoading(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, String(f.get("email")), String(f.get("password")));
      router.replace("/pedidos");
    } catch {
      setError("Correo o contraseña incorrectos.");
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-sm items-center px-4">
      <form onSubmit={submit} className="w-full space-y-4 rounded-lg bg-white p-6 shadow">
        <h1 className="text-xl font-semibold">Panel de administración</h1>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Correo</span>
          <input name="email" type="email" required autoComplete="username" className="w-full rounded border border-neutral-300 px-3 py-2" />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Contraseña</span>
          <input name="password" type="password" required autoComplete="current-password" className="w-full rounded border border-neutral-300 px-3 py-2" />
        </label>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button disabled={loading} className="w-full bg-black px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
          {loading ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </main>
  );
}
