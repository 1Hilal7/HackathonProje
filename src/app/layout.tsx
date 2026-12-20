import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KOBİ-Konsorsiyum | Ortak Üretim Kararı",
  description: "Sipariş şartlarını, atölye kapasitesini ve nakit ihtiyacını değerlendirerek ortak üretim kararını destekleyen çalışma alanı.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
