"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { ADMIN_EMAILS, auth } from "@/lib/firebase";

// Protege el panel: sin sesión redirige a /login; con una cuenta que no es de admin muestra un aviso
export function AuthGate({ children }: { children: (user: User) => React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) router.replace("/login");
    });
  }, [router]);

  if (user === undefined) return <p className="p-8 text-sm text-neutral-500">Cargando…</p>;
  if (!user) return null;

  const allowed = ADMIN_EMAILS.length === 0 || ADMIN_EMAILS.includes((user.email ?? "").toLowerCase());
  if (!allowed) {
    return (
      <main className="mx-auto max-w-md p-8 text-center">
        <h1 className="text-lg font-semibold">Sin permiso</h1>
        <p className="mt-2 text-sm text-neutral-600">{user.email} no es una cuenta de administrador.</p>
        <button onClick={() => signOut(auth)} className="mt-4 rounded border px-4 py-2 text-sm">Cerrar sesión</button>
      </main>
    );
  }
  return <>{children(user)}</>;
}
