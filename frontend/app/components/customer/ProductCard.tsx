"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Eye, ShoppingCart } from "lucide-react";
import { usePrefs } from "../../hooks/usePrefs";
import { useShop } from "../../hooks/useShop";
import { rupiah, stockStatus } from "../../lib/stock";
import type { Item } from "../../types/item";
import { FavoriteButton } from "./FavoriteButton";
import { ItemVisual } from "./ItemVisual";
import { StatusBadge } from "./StatusBadge";

export function ProductCard({
  item,
  index,
  layout = "grid",
  onQuickView,
}: {
  item: Item;
  index: number;
  layout?: "grid" | "list";
  onQuickView: (item: Item) => void;
}) {
  const { t } = usePrefs();
  const shop = useShop();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const status = stockStatus(item.stok);
  const inCart = shop.qtyOf(item.id);
  const canAdd = item.stok > 0 && inCart < item.stok;

  // Tilt 3D ringan lewat CSS variable (tanpa re-render).
  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reduce || layout === "list" || e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--ry", `${px * 7}deg`);
    el.style.setProperty("--rx", `${-py * 7}deg`);
    el.style.setProperty("--gx", `${(px + 0.5) * 100}%`);
    el.style.setProperty("--gy", `${(py + 0.5) * 100}%`);
  }
  function onLeave() {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--rx", "0deg");
  }

  function addToCart() {
    shop.add(item.id, item.stok);
    shop.notify(`${t.added}: ${item.nama_barang}`);
  }

  return (
    <motion.div
      className="cp-card-wrap"
      initial={reduce ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index, 12) * 0.04, ease: "easeOut" }}
    >
      <div
        ref={ref}
        className={layout === "list" ? "cp-card cp-card-list" : "cp-card"}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
      >
        <div className="cp-card-media">
          <Link href={`/customer/items/${item.id}`} tabIndex={-1} aria-hidden="true">
            <ItemVisual name={item.nama_barang} />
          </Link>
          {status === "low" && <span className="cp-ribbon cp-ribbon-low">{t.onlyLeft} {item.stok}</span>}
          {status === "out" && <span className="cp-ribbon cp-ribbon-out">{t.soldOut}</span>}
          <FavoriteButton id={item.id} className="cp-card-fav" />
          <button type="button" className="cp-quick" onClick={() => onQuickView(item)}>
            <Eye size={15} /> {t.quickView}
          </button>
        </div>
        <div className="cp-card-body">
          <div className="cp-card-top">
            <Link href={`/customer/items/${item.id}`} className="cp-card-title"><h3>{item.nama_barang}</h3></Link>
            <StatusBadge status={status} />
          </div>
          <p className="cp-card-desc">{item.keterangan || t.noDesc}</p>
          <div className="cp-card-foot">
            <div>
              <span className="cp-price">{rupiah(item.harga)}</span>
              <span className="cp-stock">{t.stock}: <b>{item.stok}</b></span>
            </div>
            <button
              type="button"
              className="cp-cart-btn"
              onClick={addToCart}
              disabled={!canAdd}
              aria-label={`${t.addToCart}: ${item.nama_barang}`}
              title={inCart > 0 ? `${inCart} ${t.inCart}` : t.addToCart}
            >
              <ShoppingCart size={18} />
              {inCart > 0 && <span className="cp-cart-badge">{inCart}</span>}
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
