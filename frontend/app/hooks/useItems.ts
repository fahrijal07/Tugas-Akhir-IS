"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError, apiFetch } from "../lib/api";
import type { Item } from "../types/item";

type State = { items: Item[]; loading: boolean; error: "network" | "load" | null };

// Ambil semua barang satu kali; pencarian/filter dilakukan di klien.
export function useItems() {
  const [state, setState] = useState<State>({ items: [], loading: true, error: null });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    apiFetch<Item[]>("/items")
      .then((items) => {
        if (!cancelled) setState({ items, loading: false, error: null });
      })
      .catch((e) => {
        if (cancelled) return;
        const network = e instanceof ApiError && e.status === 0;
        setState({ items: [], loading: false, error: network ? "network" : "load" });
      });
    return () => {
      cancelled = true;
    };
  }, [nonce]);

  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    setNonce((n) => n + 1);
  }, []);

  return { ...state, reload };
}
