import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TOKO | FastAPI System",
  description: "Dashboard pengelolaan data barang",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <head>
        {/* Font portal Customer (Rubik + Nunito Sans). Tidak lewat @import CSS: Tailwind menaruh @import url() setelah aturan lain sehingga dev server error. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- root layout: berlaku untuk semua halaman */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Nunito+Sans:wght@400;500;600;700&family=Rubik:wght@500;600;700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}