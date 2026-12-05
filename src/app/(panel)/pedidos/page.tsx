"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { STATUSES, formatCOP, formatDate, type Order } from "@/lib/orders";
import { StatusBadge } from "@/components/StatusBadge";

export default function PedidosPage() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");

  // Lista en tiempo real: aparece un pedido nuevo sin recargar
  useEffect(() => {
    const qry = query(collection(db, "pedidos"), orderBy("fechaCreacion", "desc"), limit(300));
    return onSnapshot(
      qry,
      (snap) => setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Order)),
      (err) => setError(err.code === "permission-denied" ? "Sin permiso: revisa las reglas de Firestore y tu correo de admin." : err.message),
    );
  }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (orders ?? []).filter(
      (o) =>
        (!status || o.estado === status) &&
        (!term || `${o.orderId} ${o.cliente?.nombre} ${o.cliente?.correo} ${o.cliente?.ciudad}`.toLowerCase().includes(term)),
    );
  }, [orders, status, q]);

  const stats = useMemo(() => {
    const all = orders ?? [];
    const paid = all.filter((o) => o.estado === "Pagado" || o.estado === "Enviado" || o.estado === "Entregado");
    return {
      total: all.length,
      pending: all.filter((o) => o.estado === "Pendiente").length,
      paid: paid.length,
      sales: paid.reduce((s, o) => s + o.total, 0),
    };
  }, [orders]);

  if (error) return <p role="alert" className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>;
  if (!orders) return <p className="text-sm text-neutral-500">Cargando pedidos…</p>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Pedidos", String(stats.total)],
          ["Pendientes de pago", String(stats.pending)],
          ["Pagados / en curso", String(stats.paid)],
          ["Ventas confirmadas", formatCOP(stats.sales)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-white p-4 shadow-sm">
            <p className="text-xs text-neutral-500">{label}</p>
            <p className="mt-1 text-xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por referencia, cliente, correo o ciudad"
          className="min-w-64 flex-1 rounded border border-neutral-300 bg-white px-3 py-2 text-sm"
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded border border-neutral-300 bg-white px-3 py-2 text-sm">
          <option value="">Todos los estados</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-lg bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
            <tr>
              <th className="px-4 py-3">Fecha</th>
              <th className="px-4 py-3">Referencia</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Ciudad</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {filtered.map((o) => (
              <tr key={o.id} className="hover:bg-neutral-50">
                <td className="whitespace-nowrap px-4 py-3">{formatDate(o)}</td>
                <td className="px-4 py-3 font-medium">
                  <Link href={`/pedidos/${o.id}`} className="underline">{o.orderId}</Link>
                </td>
                <td className="px-4 py-3">{o.cliente?.nombre}<span className="block text-xs text-neutral-500">{o.cliente?.correo}</span></td>
                <td className="px-4 py-3">{o.cliente?.ciudad}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right">{formatCOP(o.total)}</td>
                <td className="px-4 py-3"><StatusBadge status={o.estado} /></td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-neutral-500">No hay pedidos con esos filtros.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
