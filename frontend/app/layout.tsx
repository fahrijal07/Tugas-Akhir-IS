import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TOKO | FastAPI System",
  description: "Dashboard pengelolaan data barang",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}