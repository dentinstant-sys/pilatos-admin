import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { storage } from "./firebase";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_ORIGINAL = 15 * 1024 * 1024; // lo que se acepta del dispositivo
const MAX_UPLOAD = 5 * 1024 * 1024; // lo que acepta Storage (ver storage.rules)
const MAX_SIDE = 1600;

// Reduce la foto (lado mayor 1600 px, WebP) para que la tienda cargue rápido. Si algo falla, se sube la original.
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size <= 1.5 * 1024 * 1024) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/webp", 0.85));
  } catch {
    return file;
  }
}

// Sube una foto a Firebase Storage (carpeta productos/) y devuelve su URL pública
export async function uploadProductImage(file: File): Promise<string> {
  if (!TYPES[file.type]) throw new Error(`${file.name}: usa una imagen JPG, PNG o WebP`);
  if (file.size > MAX_ORIGINAL) throw new Error(`${file.name}: pesa más de 15 MB`);
  const blob = await shrink(file);
  if (blob.size > MAX_UPLOAD) throw new Error(`${file.name}: sigue pesando más de 5 MB`);

  const ext = TYPES[blob.type] ?? TYPES[file.type];
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const r = ref(storage, `productos/${name}`);
  await uploadBytes(r, blob, { contentType: blob.type || file.type, cacheControl: "public,max-age=31536000" });
  return getDownloadURL(r);
}
