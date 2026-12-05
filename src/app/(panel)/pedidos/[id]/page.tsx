"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { doc, onSnapshot, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { STATUSES, formatCOP, formatDate, type Order, type OrderStatus } from "@/lib/orders";
import { StatusBadge } from "@/components/StatusBadge";

export default function PedidoPage() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return onSnapshot(
      doc(db, "pedidos", id),
      (snap) => setOrder(snap.exists() ? ({ id: snap.id, ...snap.data() } as Order) : null),
      (err) => setError(err.message),
    );
  }, [id]);

  if (error) return <p role="alert" className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>;
  if (order === undefined) return <p className="text-sm text-neutral-500">Cargando…</p>;
  if (order === null) return <p className="text-sm">Pedido no encontrado. <Link href="/pedidos" className="underline">Volver</Link></p>;

  return <Detail key={`${order.id}-${order.estado}-${order.notas ?? ""}`} order={order} />;
}

// Se remonta cuando cambian estado/notas en la base de datos, así el formulario siempre parte del valor guardado
function Detail({ order }: { order: Order }) {
  const [estado, setEstado] = useState<OrderStatus>(order.estado);
  const [notas, setNotas] = useState(order.notas ?? "");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const dirty = estado !== order.estado || notas !== (order.notas ?? "");

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await updateDoc(doc(db, "pedidos", order.id), { estado, notas, actualizadoEn: serverTimestamp() });
      setMsg("Cambios guardados");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "No se pudo guardar");
    }
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      <Link href="/pedidos" className="text-sm underline">← Pedidos</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{order.orderId}</h1>
        <StatusBadge status={order.estado} />
        <span className="text-sm text-neutral-500">{formatDate(order)}</span>
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_340px]">
        <section className="space-y-6">
          <div className="rounded-lg bg-white p-5 shadow-sm">
            <h2 className="mb-3 font-semibold">Productos</h2>
            <ul className="divide-y divide-neutral-100 text-sm">
              {order.items.map((i) => (
                <li key={i.skuId} className="flex justify-between gap-4 py-3">
                  <span>
                    {i.quantity} × {i.name}
                    <span className="block text-neutral-500">{[i.color, i.size && `Talla ${i.size}`].filter(Boolean).join(" · ")}</span>
                  </span>
                  <span>{formatCOP(i.unitPrice * i.quantity)}</span>
                </li>
              ))}
            </ul>
            {(!!order.descuento || !!order.envio?.precio) && (
              <>
                <p className="mt-3 flex justify-between border-t border-neutral-200 pt-3 text-sm"><span>Subtotal</span><span>{formatCOP(order.subtotal ?? order.total + (order.descuento ?? 0) - (order.envio?.precio ?? 0))}</span></p>
                {!!order.descuento && (
                  <p className="flex justify-between py-1 text-sm text-emerald-700"><span>Descuento{order.cupon ? ` (${order.cupon})` : ""}</span><span>-{formatCOP(order.descuento)}</span></p>
                )}
                {!!order.envio?.precio && <p className="flex justify-between py-1 text-sm"><span>Envío</span><span>{formatCOP(order.envio.precio)}</span></p>}
              </>
            )}
            <p className={`flex justify-between pt-3 font-semibold ${order.descuento || order.envio?.precio ? "" : "mt-3 border-t border-neutral-200"}`}>
              <span>Total</span>
              <span>{formatCOP(order.total)}</span>
            </p>
          </div>

          <div className="rounded-lg bg-white p-5 text-sm shadow-sm">
            <h2 className="mb-3 font-semibold">Cliente y envío</h2>
            <dl className="grid grid-cols-[110px_1fr] gap-y-2">
              <dt className="text-neutral-500">Nombre</dt><dd>{order.cliente.nombre}</dd>
              <dt className="text-neutral-500">Correo</dt><dd>{order.cliente.correo}</dd>
              {order.cliente.documento && (
                <><dt className="text-neutral-500">Documento</dt><dd>{order.cliente.documentoTipo} {order.cliente.documento}</dd></>
              )}
              <dt className="text-neutral-500">Dirección</dt><dd>{order.cliente.direccion}</dd>
              {order.cliente.direccionExtra && (
                <><dt className="text-neutral-500">Adicional</dt><dd>{order.cliente.direccionExtra}</dd></>
              )}
              <dt className="text-neutral-500">Ciudad</dt><dd>{[order.cliente.ciudad, order.cliente.departamento].filter(Boolean).join(", ")}</dd>
              {order.envio && (
                <><dt className="text-neutral-500">Envío</dt><dd>{order.envio.nombre} · {order.envio.dias} · {order.envio.precio ? formatCOP(order.envio.precio) : "Gratis"}</dd></>
              )}
              <dt className="text-neutral-500">Pago</dt><dd>{order.metodoPago}</dd>
            </dl>
          </div>
        </section>

        <aside className="h-fit space-y-4 rounded-lg bg-white p-5 shadow-sm">
          <h2 className="font-semibold">Gestionar pedido</h2>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Estado</span>
            <select value={estado} onChange={(e) => setEstado(e.target.value as OrderStatus)} className="w-full rounded border border-neutral-300 px-3 py-2">
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Notas internas</span>
            <textarea value={notas} onChange={(e) => setNotas(e.target.value)} rows={4} maxLength={1000} className="w-full rounded border border-neutral-300 px-3 py-2" />
          </label>
          <button onClick={save} disabled={!dirty || saving} className="w-full bg-black px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40">
            {saving ? "Guardando…" : "Guardar cambios"}
          </button>
          {msg && <p role="status" className="text-sm text-neutral-600">{msg}</p>}
          {order.boldUrl && (
            <a href={order.boldUrl} target="_blank" rel="noreferrer" className="block text-sm underline">Ver link de pago de Bold</a>
          )}
        </aside>
      </div>
    </div>
  );
}
