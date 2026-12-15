"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Heart, LayoutGrid, List, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { usePrefs } from "../../hooks/usePrefs";

export type StatusFilter = "all" | "available" | "low" | "out" | "fav";
export type Layout = "grid" | "list";
export type SortKey = "name-asc" | "name-desc" | "stock-desc" | "stock-asc" | "price-asc" | "price-desc";

type Props = {
  input: string;
  onInput: (v: string) => void;
  status: StatusFilter;
  onStatus: (s: StatusFilter) => void;
  sort: SortKey;
  onSort: (s: SortKey) => void;
  layout: Layout;
  onLayout: (l: Layout) => void;
  activeCount: number;
  onReset: () => void;
};

export function CatalogToolbar(p: Props) {
  const { t } = usePrefs();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const statuses: { key: StatusFilter; label: React.ReactNode }[] = [
    { key: "all", label: t.all },
    { key: "available", label: t.available },
    { key: "low", label: t.low },
    { key: "out", label: t.out },
    { key: "fav", label: <><Heart size={15} aria-hidden="true" /> {t.favorite}</> },
  ];
  const sorts: { key: SortKey; label: string }[] = [
    { key: "name-asc", label: t.sortNameAsc },
    { key: "name-desc", label: t.sortNameDesc },
    { key: "stock-desc", label: t.sortStockDesc },
    { key: "stock-asc", label: t.sortStockAsc },
    { key: "price-asc", label: t.sortPriceAsc },
    { key: "price-desc", label: t.sortPriceDesc },
  ];

  const chips = (
    <div className="cp-chips" role="group" aria-label={t.filters}>
      {statuses.map((s) => (
        <button
          key={s.key}
          type="button"
          className={p.status === s.key ? "cp-chip on" : "cp-chip"}
          aria-pressed={p.status === s.key}
          onClick={() => p.onStatus(s.key)}
        >
          {s.label}
        </button>
      ))}
    </div>
  );

  const layoutToggle = (
    <div className="cp-layout-toggle" role="group" aria-label={t.gridView}>
      <button type="button" className={p.layout === "grid" ? "on" : ""} aria-pressed={p.layout === "grid"} onClick={() => p.onLayout("grid")} aria-label={t.gridView}>
        <LayoutGrid size={17} />
      </button>
      <button type="button" className={p.layout === "list" ? "on" : ""} aria-pressed={p.layout === "list"} onClick={() => p.onLayout("list")} aria-label={t.listView}>
        <List size={17} />
      </button>
    </div>
  );

  const sortSelect = (
    <select
      className="cp-select"
      value={p.sort}
      onChange={(e) => p.onSort(e.target.value as SortKey)}
      aria-label={t.sort}
    >
      {sorts.map((s) => (
        <option key={s.key} value={s.key}>{s.label}</option>
      ))}
    </select>
  );

  return (
    <div className="cp-toolbar">
      <div className="cp-search cp-search-lg">
        <Search size={20} aria-hidden="true" />
        <input
          value={p.input}
          onChange={(e) => p.onInput(e.target.value)}
          placeholder={t.search}
          aria-label={t.search}
        />
        {p.input && (
          <button type="button" className="cp-search-clear" onClick={() => p.onInput("")} aria-label={t.clear}>
            <X size={16} />
          </button>
        )}
      </div>

      <div className="cp-toolbar-desktop">
        {chips}
        {sortSelect}
        {layoutToggle}
        {p.activeCount > 0 && (
          <button type="button" className="cp-link-btn" onClick={p.onReset}>
            <RotateCcw size={14} /> {t.reset} ({p.activeCount})
          </button>
        )}
      </div>

      <div className="cp-toolbar-mobile">
        <button type="button" className="cp-btn cp-btn-ghost" onClick={() => setOpen(true)}>
          <SlidersHorizontal size={16} /> {t.filters}
          {p.activeCount > 0 && <span className="cp-count">{p.activeCount}</span>}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="cp-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.div
              className="cp-sheet"
              role="dialog"
              aria-modal="true"
              aria-label={t.filters}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "tween", duration: 0.25 }}
            >
              <div className="cp-drawer-top">
                <b>{t.filters}</b>
                <button type="button" className="cp-icon-btn" onClick={() => setOpen(false)} aria-label={t.close}>
                  <X size={20} />
                </button>
              </div>
              <h4>{t.status}</h4>
              {chips}
              <h4>{t.sort}</h4>
              {sortSelect}
              <div className="cp-sheet-actions">
                <button type="button" className="cp-btn cp-btn-ghost" onClick={p.onReset}>
                  <RotateCcw size={16} /> {t.reset}
                </button>
                <button type="button" className="cp-btn cp-btn-primary" onClick={() => setOpen(false)}>
                  {t.close}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
