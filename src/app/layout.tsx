import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zahr Manga Reader — Baca Manga Online",
  description:
    "Jelajahi manga terbaru dan populer dari berbagai provider dengan Zahr Manga Reader.",
  applicationName: "Zahr Manga Reader",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
