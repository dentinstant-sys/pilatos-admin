import type { Timestamp } from "firebase/firestore";

export const STATUSES = ["Pendiente", "Pagado", "Enviado", "Entregado", "Cancelado"] as const;
export type OrderStatus = (typeof STATUSES)[number];

export type OrderItem = {
  skuId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  size?: string | null;
  color?: string | null;
};

export type Order = {
  id: string;
  orderId: string;
  cliente: {
    nombre: string;
    correo: string;
    documentoTipo?: string;
    documento?: string;
    departamento?: string;
    ciudad: string;
    direccion: string;
    direccionExtra?: string;
  };
  envio?: { id: string; nombre: string; dias: string; precio: number };
  items: OrderItem[];
  subtotal?: number;
  descuento?: number;
  cupon?: string;
  total: number;
  metodoPago: string;
  estado: OrderStatus;
  boldUrl?: string;
  notas?: string;
  fechaCreacion?: Timestamp;
  fechaTexto?: string;
};

const cop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
export const formatCOP = (n: number) => cop.format(n);

export const formatDate = (o: Pick<Order, "fechaCreacion" | "fechaTexto">) =>
  o.fechaCreacion
    ? o.fechaCreacion.toDate().toLocaleString("es-CO", { timeZone: "America/Bogota", dateStyle: "medium", timeStyle: "short" })
    : (o.fechaTexto ?? "—");

export const STATUS_STYLES: Record<OrderStatus, string> = {
  Pendiente: "bg-amber-100 text-amber-800",
  Pagado: "bg-emerald-100 text-emerald-800",
  Enviado: "bg-blue-100 text-blue-800",
  Entregado: "bg-neutral-200 text-neutral-800",
  Cancelado: "bg-red-100 text-red-800",
};
