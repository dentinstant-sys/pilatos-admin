import Link from "next/link";
import { ProductForm } from "@/components/ProductForm";

export default function NuevoProductoPage() {
  return (
    <div className="space-y-6">
      <Link href="/productos" className="text-sm underline">← Productos</Link>
      <h1 className="text-2xl font-semibold">Agregar producto</h1>
      <ProductForm />
    </div>
  );
}
