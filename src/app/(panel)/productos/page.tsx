"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { formatCOP } from "@/lib/orders";
import type { StoredProduct } from "@/lib/products";

export default function ProductosPage() {
  const [items, setItems] = useState<StoredProduct[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    return onSnapshot(
      collection(db, "productos"),
      (snap) => setItems(snap.docs.map((d) => ({ ...d.data(), slug: d.id }) as StoredProduct)),
      (err) => setError(err.code === "permission-denied" ? "Sin permiso: publica las reglas de Firestore (incluyen la colección productos)." : err.message),
    );
  }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (items ?? [])
      .filter((p) => !term || `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(term))
      .sort((a, b) => (b.creadoEn?.toMillis() ?? 0) - (a.creadoEn?.toMillis() ?? 0));
  }, [items, q]);

  const toggle = (p: StoredProduct) =>
    updateDoc(doc(db, "productos", p.slug), { activo: !(p.activo !== false), actualizadoEn: serverTimestamp() }).catch((e) => setError(e.message));

  const remove = async (p: StoredProduct) => {
    if (!window.confirm(`¿Eliminar "${p.name}"? Esta acción no se puede deshacer.`)) return;
    try {
      await deleteDoc(doc(db, "productos", p.slug));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo eliminar");
    }
  };

  if (error) return <p role="alert" className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>;
  if (!items) return <p className="text-sm text-neutral-500">Cargando productos…</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-semibold">Productos</h1>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nombre, marca o categoría"
          className="min-w-64 rounded border border-neutral-300 bg-white px-3 py-2 text-sm"
        />
        <Link href="/productos/nuevo" className="rounded bg-black px-4 py-2 text-sm font-semibold text-white">+ Agregar producto</Link>
      </div>

      <p className="text-sm text-neutral-500">
        Este es el catálogo de la tienda. Los cambios pueden tardar hasta un minuto en verse en la web.
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-lg bg-white p-10 text-center text-sm text-neutral-500 shadow-sm">
          {items.length === 0 ? "Todavía no has agregado productos." : "Sin resultados."}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
              <tr>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3">Categoría</th>
                <th className="px-4 py-3 text-right">Precio</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3">Visible</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filtered.map((p) => (
                <tr key={p.slug}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.images?.[0]} alt="" className="h-14 w-11 rounded border border-neutral-200 object-cover" />
                      <div>
                        <p className="font-medium">{p.name}</p>
                        <p className="text-xs text-neutral-500">{p.brand}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">{p.categoryPath?.join(" › ")}</td>
                  <td className="px-4 py-3 text-right">
                    {formatCOP(p.price)}
                    {p.discount > 0 && <span className="block text-xs text-neutral-500 line-through">{formatCOP(p.listPrice)}</span>}
                  </td>
                  <td className="px-4 py-3 text-right">{p.skus?.reduce((s, k) => s + k.stock, 0)}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggle(p)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.activo !== false ? "bg-emerald-100 text-emerald-800" : "bg-neutral-200 text-neutral-600"}`}
                    >
                      {p.activo !== false ? "Sí" : "No"}
                    </button>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <Link href={`/productos/${p.slug}`} className="mr-3 underline">Editar</Link>
                    <button onClick={() => remove(p)} className="text-red-600 underline">Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
