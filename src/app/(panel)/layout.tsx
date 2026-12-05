"use client";

import Link from "next/link";
import { signOut } from "firebase/auth";
import { AuthGate } from "@/components/AuthGate";
import { auth } from "@/lib/firebase";

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      {(user) => (
        <>
          <header className="border-b border-neutral-200 bg-white">
            <div className="mx-auto flex max-w-screen-xl items-center justify-between px-4 py-3">
              <nav className="flex items-center gap-6 text-sm">
                <span className="font-black tracking-tight">PILATOS · ADMIN</span>
                <Link href="/pedidos" className="font-medium hover:underline">Pedidos</Link>
                <Link href="/productos" className="font-medium hover:underline">Productos</Link>
                <Link href="/suscriptores" className="font-medium hover:underline">Suscriptores</Link>
              </nav>
              <div className="flex items-center gap-4 text-sm text-neutral-600">
                <span className="hidden sm:inline">{user.email}</span>
                <button onClick={() => signOut(auth)} className="rounded border border-neutral-300 px-3 py-1.5 hover:bg-neutral-100">Salir</button>
              </div>
            </div>
          </header>
          <div className="mx-auto max-w-screen-xl px-4 py-6">{children}</div>
        </>
      )}
    </AuthGate>
  );
}
