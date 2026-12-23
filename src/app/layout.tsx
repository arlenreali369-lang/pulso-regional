import type { Metadata } from "next";
import { SITE_NAME, SITE_SLOGAN } from "@/lib/constants";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://pulso-regional.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: `${SITE_NAME} — ${SITE_SLOGAN}`,
  description:
    "Plataforma regional de notícias, pautas coletivas e enquetes de João Neiva, Ibiraçu e Aracruz (ES).",
  openGraph: {
    title: SITE_NAME,
    description: SITE_SLOGAN,
    type: "website",
    locale: "pt_BR",
    siteName: SITE_NAME
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-[#FAF9F7] text-[#18181B]">
        {children}
      </body>
    </html>
  );
}
