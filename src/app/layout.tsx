import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "KOBİ-Konsorsiyum | Ortak Üretim & Nakit Karar Kokpiti",
  description:
    "Tek başına yetişemeyen sanayi siparişlerini hangi onaylı atölyeyle, hangi tarihte ve en az ne kadar avansla kabul edebileceğinizi hesaplayan karar motoru.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="tr"
      className={`dark ${plusJakarta.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[#F5F7FA] font-sans text-slate-900 antialiased selection:bg-emerald-500/20 selection:text-emerald-200 dark:bg-obsidian-950 dark:text-slate-100">
        {children}
      </body>
    </html>
  );
}
