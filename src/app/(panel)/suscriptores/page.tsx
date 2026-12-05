"use client";

import { useEffect, useMemo, useState } from "react";
import { collection, deleteField, doc, onSnapshot, updateDoc, type Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";

type Sub = { correo: string; nombre: string; apellido: string; telefono: string; codigo: string; creadoEn?: Timestamp };

export default function SuscriptoresPage() {
  const [subs, setSubs] = useState<Sub[] | null>(null);
  const [used, setUsed] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    const onErr = (e: { code: string; message: string }) =>
      setError(e.code === "permission-denied" ? "Sin permiso: publica las reglas de Firestore actualizadas (suscriptores y cupones)." : e.message);
    const a = onSnapshot(collection(db, "suscriptores"), (s) => setSubs(s.docs.map((d) => d.data() as Sub)), onErr);
    const b = onSnapshot(collection(db, "cupones"), (s) => setUsed(new Set(s.docs.filter((d) => d.data().usado).map((d) => d.id))), onErr);
    return () => {
      a();
      b();
    };
  }, []);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (subs ?? [])
      .filter((s) => !term || `${s.nombre} ${s.apellido} ${s.correo} ${s.telefono} ${s.codigo}`.toLowerCase().includes(term))
      .sort((x, y) => (y.creadoEn?.toMillis() ?? 0) - (x.creadoEn?.toMillis() ?? 0));
  }, [subs, q]);

  if (error) return <p role="alert" className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>;
  if (!subs) return <p className="text-sm text-neutral-500">Cargando suscriptores…</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-semibold">Suscriptores</h1>
        <p className="text-sm text-neutral-500">{subs.length} inscritos · {used.size} códigos usados</p>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre, correo, teléfono o código" className="min-w-64 rounded border border-neutral-300 bg-white px-3 py-2 text-sm" />
      </div>
      <div className="overflow-x-auto rounded-lg bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
            <tr><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Nombre</th><th className="px-4 py-3">Correo</th><th className="px-4 py-3">Teléfono</th><th className="px-4 py-3">Código</th><th className="px-4 py-3">Estado</th></tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-neutral-500">Sin suscriptores.</td></tr>}
            {rows.map((s) => (
              <tr key={s.correo}>
                <td className="whitespace-nowrap px-4 py-3">{s.creadoEn?.toDate().toLocaleDateString("es-CO", { timeZone: "America/Bogota" }) ?? "—"}</td>
                <td className="px-4 py-3">{s.nombre} {s.apellido}</td>
                <td className="px-4 py-3">{s.correo}</td>
                <td className="px-4 py-3">{s.telefono}</td>
                <td className="px-4 py-3 font-mono text-xs">{s.codigo}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${used.has(s.codigo) ? "bg-neutral-200 text-neutral-700" : "bg-emerald-100 text-emerald-800"}`}>
                    {used.has(s.codigo) ? "Usado" : "Disponible"}
                  </span>
                  {used.has(s.codigo) && (
                    <button
                      onClick={() => updateDoc(doc(db, "cupones", s.codigo), { usado: false, usadoEn: deleteField(), pedido: deleteField() }).catch((e) => setError(e.message))}
                      className="ml-3 text-xs underline"
                    >
                      Reactivar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
