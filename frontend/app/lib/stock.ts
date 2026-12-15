import type { Item, StockStatus } from "../types/item";

// Sama dengan ambang di halaman Admin: stok <= 5 dianggap menipis.
export const LOW_STOCK = 5;

export const stockStatus = (stok: number): StockStatus =>
  stok <= 0 ? "out" : stok <= LOW_STOCK ? "low" : "available";

export const rupiah = (n: number) => "Rp " + n.toLocaleString("id-ID");

export const hue = (s: string) => {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
};

export function summarize(items: Item[]) {
  let available = 0;
  let low = 0;
  let out = 0;
  for (const it of items) {
    const s = stockStatus(it.stok);
    if (s === "out") out++;
    else if (s === "low") low++;
    else available++;
  }
  // "Tersedia" = semua yang stoknya > 0 (termasuk menipis)
  return { total: items.length, inStock: available + low, low, out };
}
