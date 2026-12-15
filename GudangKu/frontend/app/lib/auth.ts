// Token hanya disimpan di memori (bukan localStorage) agar perilaku lama tetap:
// refresh halaman = wajib login lagi. Tetap bertahan saat pindah halaman lewat router.

export const API =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL) || "http://127.0.0.1:8000";

export type TokenPayload = { sub: string; role: string; exp: number };

let memoryToken: string | null = null;

export const getToken = () => memoryToken;
export const setToken = (t: string) => {
  memoryToken = t;
};
export const clearToken = () => {
  memoryToken = null;
};

export function decodeToken(token: string | null): TokenPayload | null {
  if (!token) return null;
  try {
    const p = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    if (typeof p.sub !== "string" || typeof p.role !== "string") return null;
    return { sub: p.sub, role: p.role, exp: Number(p.exp) || 0 };
  } catch {
    return null;
  }
}

// Situs Muzakkery (repo ROTI). Customer yang berhasil login dikirim ke sini.
export const ROTI_URL =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_ROTI_URL) || "http://localhost:5500";

// Token dikirim lewat URL fragment (#token=...). Fragment tidak ikut dikirim ke server,
// dan halaman Muzakkery langsung menghapusnya dari address bar setelah dibaca.
export const rotiShopUrl = (token: string) =>
  `${ROTI_URL.replace(/\/$/, "")}/pesan.html#token=${encodeURIComponent(token)}`;

export const homeForRole = (role: string) => (role === "admin" ? "/admin" : "/customer");

// Pesan untuk halaman login (mis. "Sesi berakhir"). Disimpan di memori, sama seperti token:
// hilang saat refresh dan aman dari hydration mismatch. Dipakai lewat useSyncExternalStore
// karena Next dapat mempertahankan halaman login lama di belakang layar.
let flash: string | null = null;
const flashListeners = new Set<() => void>();
const emitFlash = () => flashListeners.forEach((l) => l());

export function setFlash(msg: string | null) {
  flash = msg;
  emitFlash();
}
export const getFlash = () => flash;
export function subscribeFlash(cb: () => void) {
  flashListeners.add(cb);
  return () => {
    flashListeners.delete(cb);
  };
}
