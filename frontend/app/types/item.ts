export type Item = {
  id: number;
  nama_barang: string;
  stok: number;
  harga: number;
  keterangan: string;
};

export type StockStatus = "available" | "low" | "out";
