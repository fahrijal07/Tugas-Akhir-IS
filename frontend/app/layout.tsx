import type { Metadata } from "next";
<<<<<<< HEAD
import { Young_Serif, Nunito } from "next/font/google";
import "./globals.css";

const display = Young_Serif({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display",
});

const body = Nunito({
  subsets: ["latin"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "Toko Roti",
  description: "Kelola stok dan harga roti dengan mudah",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`h-full antialiased ${display.variable} ${body.variable}`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
=======
import "./globals.css";

export const metadata: Metadata = {
  title: "TOKO | FastAPI System",
  description: "Dashboard pengelolaan data barang",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
>>>>>>> radit
}