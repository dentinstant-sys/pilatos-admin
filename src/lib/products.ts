import type { Timestamp } from "firebase/firestore";

export type Sku = {
  id: string;
  size: string | null;
  color: string | null;
  price: number;
  listPrice: number;
  stock: number;
  available: boolean;
};

// Misma forma que `Product` de la tienda, más los campos de administración
export type StoredProduct = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  description: string;
  category: string;
  categoryPath: string[];
  price: number;
  listPrice: number;
  discount: number;
  images: string[];
  sizes: string[];
  colors: string[];
  available: boolean;
  skus: Sku[];
  activo: boolean;
  creadoEn?: Timestamp;
  actualizadoEn?: Timestamp;
};

export const GENDERS = ["Hombre", "Mujer"] as const;
export const TYPES = ["Ropa", "Zapatos", "Jeans", "Accesorios", "Ropa interior"] as const;
// Nombres de color que la tienda reconoce para el filtro de colores
export const COLOR_NAMES = ["Negro", "Blanco", "Gris", "Rojo", "Azul", "Verde", "Amarillo", "Naranja", "Rosado", "Morado", "Café", "Beige"];
export const DEFAULT_STOCK = 5;

export const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const splitList = (s: string, sep: RegExp = /[,\n]/) => [...new Set(s.split(sep).map((x) => x.trim()).filter(Boolean))];

export type FormValues = {
  name: string;
  brand: string;
  description: string;
  gender: string;
  type: string;
  category: string;
  listPrice: string;
  price: string;
  images: string; // una URL por línea
  sizes: string; // separadas por coma
  colors: string; // separados por coma
  stock: Record<string, number>;
  activo: boolean;
};

export const variantKey = (size: string | null, color: string | null) => `${size ?? ""}|${color ?? ""}`;

export function variantsOf(sizes: string[], colors: string[]) {
  const ss: (string | null)[] = sizes.length ? sizes : [null];
  const cs: (string | null)[] = colors.length ? colors : [null];
  return ss.flatMap((size) => cs.map((color) => ({ size, color })));
}

export const emptyValues = (): FormValues => ({
  name: "",
  brand: "",
  description: "",
  gender: GENDERS[0],
  type: TYPES[0],
  category: "",
  listPrice: "",
  price: "",
  images: "",
  sizes: "",
  colors: "",
  stock: {},
  activo: true,
});

export const valuesFrom = (p: StoredProduct): FormValues => ({
  name: p.name,
  brand: p.brand,
  description: p.description,
  gender: p.categoryPath[0] ?? GENDERS[0],
  type: p.categoryPath[1] ?? TYPES[0],
  category: p.category,
  listPrice: String(p.listPrice),
  price: String(p.price),
  images: p.images.join("\n"),
  sizes: p.sizes.join(", "),
  colors: p.colors.join(", "),
  stock: Object.fromEntries(p.skus.map((s) => [variantKey(s.size, s.color), s.stock])),
  activo: p.activo !== false,
});

export function validate(v: FormValues): string | null {
  if (v.name.trim().length < 3) return "Escribe el nombre del producto.";
  if (!v.brand.trim()) return "Escribe la marca.";
  if (!v.category.trim()) return "Escribe la categoría (ej. Camisetas).";
  const price = Number(v.price);
  const list = Number(v.listPrice);
  if (!Number.isFinite(price) || price <= 0) return "El precio de venta debe ser mayor que 0.";
  if (!Number.isFinite(list) || list < price) return "El precio de lista debe ser mayor o igual al precio de venta.";
  const images = splitList(v.images, /\n/);
  if (!images.length) return "Agrega al menos una imagen.";
  if (images.some((u) => !/^https:\/\/\S+$/i.test(u))) return "Las imágenes deben ser URLs que empiecen por https://";
  return null;
}

// Convierte el formulario en el documento que lee la tienda (los precios del carrito se recalculan en el servidor con este documento)
export function buildProduct(v: FormValues, slug: string, existing?: StoredProduct): Omit<StoredProduct, "creadoEn" | "actualizadoEn"> {
  const price = Math.round(Number(v.price));
  const listPrice = Math.round(Number(v.listPrice));
  const sizes = splitList(v.sizes);
  const colors = splitList(v.colors);
  const skus: Sku[] = variantsOf(sizes, colors).map(({ size, color }) => {
    const stock = Math.max(0, Math.floor(v.stock[variantKey(size, color)] ?? DEFAULT_STOCK));
    // Al editar se conserva el id de cada variante para no romper carritos guardados
    const previous = existing?.skus.find((k) => variantKey(k.size, k.color) === variantKey(size, color));
    return {
      id: previous?.id ?? `${slug}-${slugify(size ?? "unica")}-${slugify(color ?? "unico")}`,
      size,
      color,
      price,
      listPrice,
      stock,
      available: stock > 0,
    };
  });
  return {
    id: existing?.id ?? `adm-${slug}`,
    slug,
    name: v.name.trim(),
    brand: v.brand.trim(),
    description: v.description.trim(),
    category: v.category.trim(),
    categoryPath: [v.gender, v.type, v.category.trim()],
    price,
    listPrice,
    discount: listPrice > price ? Math.round((1 - price / listPrice) * 100) : 0,
    images: splitList(v.images, /\n/),
    sizes,
    colors,
    available: skus.some((s) => s.available),
    skus,
    activo: v.activo,
  };
}
