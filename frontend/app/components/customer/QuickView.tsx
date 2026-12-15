"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ShoppingCart, X } from "lucide-react";
import { usePrefs } from "../../hooks/usePrefs";
import { useShop } from "../../hooks/useShop";
import { rupiah, stockStatus } from "../../lib/stock";
import type { Item } from "../../types/item";
import { FavoriteButton } from "./FavoriteButton";
import { ItemVisual } from "./ItemVisual";
import { QuantityStepper } from "./QuantityStepper";
import { StatusBadge } from "./StatusBadge";

export function QuickView({ item, onClose }: { item: Item; onClose: () => void }) {
  const { t } = usePrefs();
  const shop = useShop();
  const [qty, setQty] = useState(1);
  const room = Math.max(0, item.stok - shop.qtyOf(item.id));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function add() {
    shop.add(item.id, item.stok, Math.min(qty, room));
    shop.notify(`${t.added}: ${item.nama_barang}`);
    onClose();
  }

  return (
    <>
      <motion.div className="cp-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div
        className="cp-modal"
        role="dialog"
        aria-modal="true"
        aria-label={item.nama_barang}
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.2 }}
      >
        <button type="button" className="cp-icon-btn cp-modal-close" onClick={onClose} aria-label={t.close}>
          <X size={18} />
        </button>
        <ItemVisual name={item.nama_barang} large />
        <div className="cp-detail-info">
          <StatusBadge status={stockStatus(item.stok)} />
          <h2>{item.nama_barang}</h2>
          <p className="cp-detail-price">{rupiah(item.harga)}</p>
          <p className="cp-detail-desc">{item.keterangan || t.noDesc}</p>
          <p className="cp-stock">{t.stock}: <b>{item.stok}</b></p>
          <div className="cp-buy-row">
            <QuantityStepper value={Math.min(qty, Math.max(1, room))} max={Math.max(1, room)} onChange={setQty} />
            <button type="button" className="cp-btn cp-btn-cta" onClick={add} disabled={room <= 0}>
              <ShoppingCart size={18} /> {t.addToCart}
            </button>
            <FavoriteButton id={item.id} />
          </div>
          <Link href={`/customer/items/${item.id}`} className="cp-link-btn" onClick={onClose}>{t.viewDetail}</Link>
        </div>
      </motion.div>
    </>
  );
}
