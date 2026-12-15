// Alamat backend GudangKu (FastAPI). Ubah bila backend berjalan di alamat lain.
window.MUZAKKERY_API = "http://127.0.0.1:8000";

// Gambar menu dicocokkan dari nama barang di GudangKu (huruf kecil, memuat kata kunci).
// Barang yang tidak cocok memakai gambar bawaan.
window.MUZAKKERY_IMAGES = [
  { match: "muzakki", src: "assets/img/rotiO.jpg" },
  { match: "pastry", src: "assets/img/pastry.jpg" },
  { match: "dessert", src: "assets/img/Dessert.jpg" },
  { match: "london", src: "assets/img/Londoncake.jpg" },
  { match: "cromboloni", src: "assets/img/cromboloni.jpg" },
  { match: "tiramisu", src: "assets/img/tiramisu.jpg" },
];
window.MUZAKKERY_DEFAULT_IMAGE = "assets/img/about-roti.jpg";
