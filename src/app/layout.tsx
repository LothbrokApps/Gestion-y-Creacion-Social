import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "UNIFREIRE AI Social Publisher — Plataforma Multi-Tenant",
  description:
    "Plataforma de marketing, conocimiento institucional verificable, estudio creativo y exportación/publicación social 100% open-source.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="antialiased">{children}</body>
    </html>
  );
}
