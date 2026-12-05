"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { uploadProductImage } from "@/lib/storage";
import {
  COLOR_NAMES,
  DEFAULT_STOCK,
  GENDERS,
  TYPES,
  buildProduct,
  emptyValues,
  slugify,
  splitList,
  validate,
  valuesFrom,
  variantKey,
  variantsOf,
  type FormValues,
  type StoredProduct,
} from "@/lib/products";

const input = "w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm";
const label = "mb-1 block text-xs font-medium text-neutral-600";

export function ProductForm({ existing }: { existing?: StoredProduct }) {
  const router = useRouter();
  const [v, setV] = useState<FormValues>(() => (existing ? valuesFrom(existing) : emptyValues()));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const set = <K extends keyof FormValues>(k: K, val: FormValues[K]) => setV((s) => ({ ...s, [k]: val }));
  const sizes = useMemo(() => splitList(v.sizes), [v.sizes]);
  const colors = useMemo(() => splitList(v.colors), [v.colors]);
  const variants = useMemo(() => variantsOf(sizes, colors), [sizes, colors]);
  const images = useMemo(() => splitList(v.images, /\n/), [v.images]);

  const price = Number(v.price);
  const list = Number(v.listPrice);
  const discount = list > price && price > 0 ? Math.round((1 - price / list) * 100) : 0;

  // Sube las fotos elegidas a Storage y agrega sus URLs a la lista de imágenes
  const onFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!files.length) return;
    setUploadError(null);
    const urls: string[] = [];
    const problems: string[] = [];
    for (const [i, f] of files.entries()) {
      setUploading(`Subiendo ${i + 1} de ${files.length}…`);
      try {
        urls.push(await uploadProductImage(f));
      } catch (err) {
        const code = (err as { code?: string }).code;
        problems.push(
          code === "storage/unauthorized"
            ? "Sin permiso para subir: publica las reglas de Storage (storage.rules) con tu correo de admin."
            : err instanceof Error
              ? err.message
              : `${f.name}: no se pudo subir`,
        );
      }
    }
    setUploading(null);
    if (urls.length) setV((s) => ({ ...s, images: [...splitList(s.images, /\n/), ...urls].join("\n") }));
    if (problems.length) setUploadError([...new Set(problems)].join(" · "));
  };

  const removeImage = (url: string) => setV((s) => ({ ...s, images: splitList(s.images, /\n/).filter((u) => u !== url).join("\n") }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const invalid = validate(v);
    if (invalid) return setError(invalid);
    if (variants.length > 200) return setError("Demasiadas combinaciones de talla y color (máximo 200).");

    setSaving(true);
    try {
      if (existing) {
        // El slug es el ID del documento y la URL pública: no cambia al editar
        const { id: _id, slug: _slug, ...data } = buildProduct(v, existing.slug, existing);
        void _id;
        void _slug;
        await updateDoc(doc(db, "productos", existing.slug), { ...data, actualizadoEn: serverTimestamp() });
      } else {
        const slug = slugify(`${v.brand} ${v.name}`);
        if (!slug) return setError("El nombre no genera una URL válida.");
        if ((await getDoc(doc(db, "productos", slug))).exists()) {
          return setError("Ya existe un producto con ese nombre y marca. Cambia el nombre para diferenciarlo.");
        }
        await setDoc(doc(db, "productos", slug), { ...buildProduct(v, slug), creadoEn: serverTimestamp() });
      }
      router.push("/productos");
    } catch (err) {
      setError(
        err instanceof Error && "code" in err && (err as { code: string }).code === "permission-denied"
          ? "Sin permiso: publica las reglas de Firestore con la colección productos y revisa tu correo de admin."
          : err instanceof Error
            ? err.message
            : "No se pudo guardar",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-6 md:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <section className="space-y-4 rounded-lg bg-white p-5 shadow-sm">
          <h2 className="font-semibold">Información</h2>
          <div>
            <label className={label} htmlFor="name">Nombre</label>
            <input id="name" className={input} value={v.name} onChange={(e) => set("name", e.target.value)} required />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="brand">Marca</label>
              <input id="brand" className={input} value={v.brand} onChange={(e) => set("brand", e.target.value)} required />
            </div>
            <div>
              <label className={label} htmlFor="category">Categoría (ej. Camisetas)</label>
              <input id="category" className={input} value={v.category} onChange={(e) => set("category", e.target.value)} required />
            </div>
            <div>
              <label className={label} htmlFor="gender">Género</label>
              <select id="gender" className={input} value={v.gender} onChange={(e) => set("gender", e.target.value)}>
                {GENDERS.map((g) => <option key={g}>{g}</option>)}
              </select>
            </div>
            <div>
              <label className={label} htmlFor="type">Tipo</label>
              <select id="type" className={input} value={v.type} onChange={(e) => set("type", e.target.value)}>
                {TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={label} htmlFor="description">Descripción</label>
            <textarea id="description" rows={5} className={input} value={v.description} onChange={(e) => set("description", e.target.value)} />
          </div>
        </section>

        <section className="space-y-4 rounded-lg bg-white p-5 shadow-sm">
          <h2 className="font-semibold">Imágenes</h2>
          <div>
            <span className={label}>Subir desde tu dispositivo</span>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded border border-neutral-300 bg-white px-4 py-2 text-sm font-medium hover:bg-neutral-50">
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={onFiles} disabled={!!uploading} />
              {uploading ?? "Elegir fotos (JPG, PNG o WebP)"}
            </label>
            {uploadError && <p role="alert" className="mt-2 text-sm text-red-600">{uploadError}</p>}
          </div>
          <div>
            <label className={label} htmlFor="images">O pega las URLs https, una por línea (la primera es la principal)</label>
            <textarea id="images" rows={4} className={`${input} font-mono text-xs`} value={v.images} onChange={(e) => set("images", e.target.value)} placeholder="https://..." />
          </div>
          {images.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {images.map((u) => (
                <div key={u} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt="" className="h-24 w-20 rounded border border-neutral-200 object-cover" />
                  <button type="button" onClick={() => removeImage(u)} aria-label="Quitar imagen" className="absolute -right-2 -top-2 h-5 w-5 rounded-full bg-black text-xs leading-5 text-white">×</button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4 rounded-lg bg-white p-5 shadow-sm">
          <h2 className="font-semibold">Tallas, colores e inventario</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="sizes">Tallas (separadas por coma)</label>
              <input id="sizes" className={input} value={v.sizes} onChange={(e) => set("sizes", e.target.value)} placeholder="S, M, L" />
            </div>
            <div>
              <label className={label} htmlFor="colors">Colores (separados por coma)</label>
              <input id="colors" list="color-names" className={input} value={v.colors} onChange={(e) => set("colors", e.target.value)} placeholder="Negro, Blanco" />
              <datalist id="color-names">{COLOR_NAMES.map((c) => <option key={c} value={c} />)}</datalist>
            </div>
          </div>
          <p className="text-xs text-neutral-500">
            Para que el filtro de colores de la tienda funcione usa estos nombres: {COLOR_NAMES.join(", ")}. Deja tallas o colores vacíos si el producto no los tiene.
          </p>
          <div className="overflow-x-auto rounded border border-neutral-200">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-500">
                <tr><th className="px-3 py-2">Talla</th><th className="px-3 py-2">Color</th><th className="px-3 py-2">Stock</th></tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {variants.map(({ size, color }) => {
                  const key = variantKey(size, color);
                  return (
                    <tr key={key}>
                      <td className="px-3 py-2">{size ?? "Única"}</td>
                      <td className="px-3 py-2">{color ?? "—"}</td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          min={0}
                          aria-label={`Stock ${size ?? "única"} ${color ?? ""}`}
                          className="w-24 rounded border border-neutral-300 px-2 py-1"
                          value={v.stock[key] ?? DEFAULT_STOCK}
                          onChange={(e) => setV((s) => ({ ...s, stock: { ...s.stock, [key]: Math.max(0, Number(e.target.value) || 0) } }))}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <aside className="space-y-6">
        <section className="space-y-4 rounded-lg bg-white p-5 shadow-sm md:sticky md:top-4">
          <h2 className="font-semibold">Precio</h2>
          <div>
            <label className={label} htmlFor="listPrice">Precio de lista (COP)</label>
            <input id="listPrice" type="number" min={0} className={input} value={v.listPrice} onChange={(e) => set("listPrice", e.target.value)} required />
          </div>
          <div>
            <label className={label} htmlFor="price">Precio de venta (COP)</label>
            <input id="price" type="number" min={0} className={input} value={v.price} onChange={(e) => set("price", e.target.value)} required />
          </div>
          <p className="text-sm text-neutral-600">Descuento: <strong>{discount}%</strong></p>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={v.activo} onChange={(e) => set("activo", e.target.checked)} />
            Visible en la tienda
          </label>

          {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          <button disabled={saving} className="w-full rounded bg-black px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            {saving ? "Guardando…" : existing ? "Guardar cambios" : "Crear producto"}
          </button>
          {existing && <p className="text-xs text-neutral-500">URL en la tienda: /producto/{existing.slug}</p>}
        </section>
      </aside>
    </form>
  );
}
