"use client";

import { useCallback, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { usePrefs } from "../../hooks/usePrefs";
import type { Item } from "../../types/item";
import { ProductCard } from "./ProductCard";
import { QuickView } from "./QuickView";

function useQuickView() {
  const [item, setItem] = useState<Item | null>(null);
  const close = useCallback(() => setItem(null), []);
  const modal = <AnimatePresence>{item && <QuickView key={item.id} item={item} onClose={close} />}</AnimatePresence>;
  return { open: setItem, modal };
}

export function ProductGrid({ items, layout = "grid" }: { items: Item[]; layout?: "grid" | "list" }) {
  const qv = useQuickView();
  return (
    <>
      <div className={layout === "list" ? "cp-grid cp-grid-list" : "cp-grid"}>
        {items.map((it, i) => (
          <ProductCard key={it.id} item={it} index={i} layout={layout} onQuickView={qv.open} />
        ))}
      </div>
      {qv.modal}
    </>
  );
}

// Baris produk yang bisa digeser (scroll-snap) ala toko online.
export function ProductRow({ items }: { items: Item[] }) {
  const { t } = usePrefs();
  const qv = useQuickView();
  const track = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => track.current?.scrollBy({ left: dir * 320, behavior: "smooth" });
  return (
    <div className="cp-row">
      <button type="button" className="cp-icon-btn cp-row-btn cp-row-prev" onClick={() => scroll(-1)} aria-label={t.scrollLeft}>
        <ChevronLeft size={20} />
      </button>
      <div ref={track} className="cp-row-track">
        {items.map((it, i) => (
          <div key={it.id} className="cp-row-item">
            <ProductCard item={it} index={i} onQuickView={qv.open} />
          </div>
        ))}
      </div>
      <button type="button" className="cp-icon-btn cp-row-btn cp-row-next" onClick={() => scroll(1)} aria-label={t.scrollRight}>
        <ChevronRight size={20} />
      </button>
      {qv.modal}
    </div>
  );
}

export function GridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="cp-grid" aria-busy="true" aria-live="polite">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="cp-skel-card">
          <div className="cp-skel cp-skel-visual" />
          <div className="cp-skel cp-skel-line" />
          <div className="cp-skel cp-skel-line cp-skel-short" />
        </div>
      ))}
    </div>
  );
}
