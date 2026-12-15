export type PaymentMethod = "transfer" | "qris" | "cod";
export type OrderStatus = "menunggu_pembayaran" | "dibayar" | "diproses" | "dibatalkan";

export type OrderLine = { item_id: number; nama_barang: string; harga: number; qty: number };

export type Order = {
  id: number;
  username: string;
  nama_penerima: string;
  telepon: string;
  alamat: string;
  metode_bayar: PaymentMethod;
  status: OrderStatus;
  total: number;
  created_at: string;
  kode_pembayaran: string;
  items: OrderLine[];
};
