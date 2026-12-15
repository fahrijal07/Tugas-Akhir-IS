"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, useSyncExternalStore } from "react";

// Keranjang & favorit hanya tersimpan di browser ini (localStorage, per akun).
// Tidak ada pesanan ke backend dan stok tidak berkurang.
type Cart = Record<number, number>; // id -> jumlah
type Saved = { fav: number[]; cart: Cart };

const EMPTY = '{"fav":[],"cart":{}}';
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};

function parse(raw: string): Saved {
  try {
    const v = JSON.parse(raw);
    return {
      fav: Array.isArray(v.fav) ? v.fav.filter((x: unknown) => Number.isInteger(x)) : [],
      cart: v.cart && typeof v.cart === "object" ? v.cart : {},
    };
  } catch {
    return { fav: [], cart: {} };
  }
}

type Shop = {
  favorites: number[];
  isFav: (id: number) => boolean;
  toggleFav: (id: number) => void;
  cart: Cart;
  cartCount: number;
  qtyOf: (id: number) => number;
  add: (id: number, max: number, qty?: number) => void;
  setQty: (id: number, qty: number, max: number) => void;
  remove: (id: number) => void;
  clearCart: () => void;
  notify: (msg: string) => void;
  cartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
};

const ShopContext = createContext<Shop | null>(null);

export function ShopProvider({ username, children }: { username: string; children: React.ReactNode }) {
  const key = `gudangku_shop_${username}`;
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key) ?? EMPTY;
      } catch {
        return EMPTY;
      }
    },
    () => EMPTY
  );
  const saved = useMemo(() => parse(raw), [raw]);

  const [cartOpen, setCartOpen] = useState(false);
  const openCart = useCallback(() => setCartOpen(true), []);
  const closeCart = useCallback(() => setCartOpen(false), []);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  }, []);

  const write = useCallback(
    (next: Saved) => {
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {}
      listeners.forEach((l) => l());
    },
    [key]
  );

  const value = useMemo<Shop>(() => {
    const clamp = (q: number, max: number) => Math.max(0, Math.min(Math.floor(q), Math.max(0, max)));
    return {
      favorites: saved.fav,
      isFav: (id) => saved.fav.includes(id),
      toggleFav: (id) =>
        write({ ...saved, fav: saved.fav.includes(id) ? saved.fav.filter((x) => x !== id) : [...saved.fav, id] }),
      cart: saved.cart,
      cartCount: Object.values(saved.cart).reduce((a, b) => a + b, 0),
      qtyOf: (id) => saved.cart[id] ?? 0,
      add: (id, max, qty = 1) => {
        const q = clamp((saved.cart[id] ?? 0) + qty, max);
        if (q > 0) write({ ...saved, cart: { ...saved.cart, [id]: q } });
      },
      setQty: (id, qty, max) => {
        const q = clamp(qty, max);
        const cart = { ...saved.cart };
        if (q > 0) cart[id] = q;
        else delete cart[id];
        write({ ...saved, cart });
      },
      remove: (id) => {
        const cart = { ...saved.cart };
        delete cart[id];
        write({ ...saved, cart });
      },
      clearCart: () => write({ ...saved, cart: {} }),
      notify,
      cartOpen,
      openCart,
      closeCart,
    };
  }, [saved, write, notify, cartOpen, openCart, closeCart]);

  return (
    <ShopContext.Provider value={value}>
      {children}
      {toast && <div className="cp-toast" role="status">{toast}</div>}
    </ShopContext.Provider>
  );
}

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error("useShop harus dipakai di dalam ShopProvider");
  return ctx;
}
