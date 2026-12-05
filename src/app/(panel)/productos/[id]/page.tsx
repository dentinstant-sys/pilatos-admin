"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ProductForm } from "@/components/ProductForm";
import type { StoredProduct } from "@/lib/products";

export default function EditarProductoPage() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<StoredProduct | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getDoc(doc(db, "productos", id))
      .then((snap) => setProduct(snap.exists() ? ({ ...snap.data(), slug: snap.id } as StoredProduct) : null))
      .catch((e) => setError(e.message));
  }, [id]);

  if (error) return <p role="alert" className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>;
  if (product === undefined) return <p className="text-sm text-neutral-500">Cargando…</p>;
  if (product === null) return <p className="text-sm">Producto no encontrado. <Link href="/productos" className="underline">Volver</Link></p>;

  return (
    <div className="space-y-6">
      <Link href="/productos" className="text-sm underline">← Productos</Link>
      <h1 className="text-2xl font-semibold">Editar producto</h1>
      <ProductForm existing={product} />
    </div>
  );
}
