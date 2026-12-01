import type { Metadata, Viewport } from "next";
import { Archivo, Inter } from "next/font/google";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Experiencia NODO · Entradas", template: "%s · Experiencia NODO" },
  description: "Entradas oficiales de Experiencia NODO en Corrientes: Nodo Central, Nodo House y Umbral.",
  openGraph: { title: "Experiencia NODO", description: "Entradas oficiales.", type: "website", locale: "es_AR" },
};

export const viewport: Viewport = { themeColor: "#070605", colorScheme: "dark", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={`${archivo.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
