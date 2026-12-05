import type { Metadata } from "next";
import { Mulish } from "next/font/google";
import "./globals.css";

const mulish = Mulish({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = { title: "Admin | Tienda", robots: { index: false, follow: false } };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={`${mulish.className} min-h-screen antialiased`}>{children}</body>
    </html>
  );
}
