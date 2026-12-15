"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { usePrefs } from "../../hooks/usePrefs";
import { useItems } from "../../hooks/useItems";
import { stockStatus } from "../../lib/stock";
import { useShop } from "../../hooks/useShop";
import { CatalogToolbar, type Layout, type SortKey, type StatusFilter } from "./CatalogToolbar";
import { GridSkeleton, ProductGrid } from "./ProductGrid";
import { EmptyState, ErrorState } from "./StateMessage";

export function CatalogView() {
  const { t } = usePrefs();
  const params = useSearchParams();
  const urlQ = params.get("q") ?? "";
  const rawStatus = params.get("status");
  const urlStatus: StatusFilter = rawStatus === "available" || rawStatus === "low" || rawStatus === "out" || rawStatus === "fav" ? rawStatus : "all";
  const { items, loading, error, reload } = useItems();

  const [input, setInput] = useState(urlQ);
  const [query, setQuery] = useState(urlQ);
  const [prevUrlQ, setPrevUrlQ] = useState(urlQ);
  const [status, setStatus] = useState<StatusFilter>(urlStatus);
  const [prevUrlStatus, setPrevUrlStatus] = useState(urlStatus);
  const [sort, setSort] = useState<SortKey>("name-asc");
  const [layout, setLayout] = useState<Layout>("grid");
  const { favorites } = useShop();

  // Pencarian dari navbar/hero (?q=) menimpa isi kotak cari.
  if (urlStatus !== prevUrlStatus) {
    setPrevUrlStatus(urlStatus);
    setStatus(urlStatus);
  }
  if (urlQ !== prevUrlQ) {
    setPrevUrlQ(urlQ);
    setInput(urlQ);
    setQuery(urlQ);
  }

  // Debounce 250ms agar tidak menyaring tiap ketikan.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  function onInput(v: string) {
    setInput(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setQuery(v), 250);
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((it) => {
      if (q && !`${it.nama_barang} ${it.keterangan}`.toLowerCase().includes(q)) return false;
      const s = stockStatus(it.stok);
      if (status === "fav") return favorites.includes(it.id);
      if (status === "available") return it.stok > 0;
      if (status === "low") return s === "low";
      if (status === "out") return s === "out";
      return true;
    });
    const by: Record<SortKey, (a: (typeof items)[0], b: (typeof items)[0]) => number> = {
      "name-asc": (a, b) => a.nama_barang.localeCompare(b.nama_barang),
      "name-desc": (a, b) => b.nama_barang.localeCompare(a.nama_barang),
      "stock-desc": (a, b) => b.stok - a.stok,
      "stock-asc": (a, b) => a.stok - b.stok,
      "price-asc": (a, b) => a.harga - b.harga,
      "price-desc": (a, b) => b.harga - a.harga,
    };
    return [...list].sort(by[sort]);
  }, [items, query, status, sort, favorites]);

  const activeCount = (query.trim() ? 1 : 0) + (status !== "all" ? 1 : 0) + (sort !== "name-asc" ? 1 : 0);
  function reset() {
    if (timer.current) clearTimeout(timer.current);
    setInput("");
    setQuery("");
    setStatus("all");
    setSort("name-asc");
  }

  return (
    <section className="cp-section">
      <div className="cp-page-head">
        <h1>{t.catalogTitle}</h1>
        <p className="cp-muted">{t.catalogDesc}</p>
      </div>

      <CatalogToolbar
        input={input}
        onInput={onInput}
        status={status}
        onStatus={setStatus}
        sort={sort}
        onSort={setSort}
        layout={layout}
        onLayout={setLayout}
        activeCount={activeCount}
        onReset={reset}
      />

      {!loading && !error && (
        <p className="cp-count-line" aria-live="polite">
          <b>{visible.length}</b> {t.found}
        </p>
      )}

      {loading ? (
        <GridSkeleton />
      ) : error ? (
        <ErrorState kind={error} onRetry={reload} />
      ) : visible.length === 0 ? (
        <EmptyState
          message={items.length === 0 ? t.emptyAll : status === "fav" && favorites.length === 0 ? t.noFav : t.emptySearch}
          action={
            items.length > 0 && (
              <button type="button" className="cp-btn cp-btn-ghost" onClick={reset}>{t.reset}</button>
            )
          }
        />
      ) : (
        <ProductGrid items={visible} layout={layout} />
      )}
    </section>
  );
}
