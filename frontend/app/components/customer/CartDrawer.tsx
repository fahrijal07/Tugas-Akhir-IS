"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowRight, Copy, ShoppingBag, Trash2, X } from "lucide-react";
import { usePrefs } from "../../hooks/usePrefs";
import { useShop } from "../../hooks/useShop";
import { useItems } from "../../hooks/useItems";
import { rupiah } from "../../lib/stock";
import { ItemVisual } from "./ItemVisual";
import { QuantityStepper } from "./QuantityStepper";
import { ErrorState } from "./StateMessage";

export function CartDrawer({ onClose }: { onClose: () => void }) {
  const { t } = usePrefs();
  const shop = useShop();
  const router = useRouter();
  const { items, loading, error, reload } = useItems();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Harga & stok dibaca dari API saat keranjang dibuka (bukan salinan lama).
  const lines = Object.entries(shop.cart).map(([id, qty]) => {
    const item = items.find((i) => i.id === Number(id));
    return { id: Number(id), qty, item, eff: item ? Math.min(qty, item.stok) : 0 };
  });
  const total = lines.reduce((sum, l) => sum + (l.item ? l.item.harga * l.eff : 0), 0);

  const payable = lines.some((l) => l.item && l.eff > 0);
  function checkout() {
    onClose();
    router.push("/customer/checkout");
  }

  async function copyList() {
    const text = lines
      .filter((l) => l.item && l.eff > 0)
      .map((l) => `${l.eff} x ${l.item!.nama_barang} @ ${rupiah(l.item!.harga)}`)
      .concat(`${t.total}: ${rupiah(total)}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      shop.notify(t.copied);
    } catch {}
  }

  return (
    <>
      <motion.div className="cp-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.aside
        className="cp-drawer cp-cart"
        role="dialog"
        aria-modal="true"
        aria-label={t.cart}
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "tween", duration: 0.25 }}
      >
        <div className="cp-drawer-top">
          <b><ShoppingBag size={18} style={{ verticalAlign: "-3px" }} /> {t.cart} ({shop.cartCount})</b>
          <button type="button" className="cp-icon-btn" onClick={onClose} aria-label={t.close}><X size={20} /></button>
        </div>

        {lines.length === 0 ? (
          <div className="cp-cart-empty"><ShoppingBag size={40} /><p>{t.cartEmpty}</p></div>
        ) : error ? (
          <ErrorState kind={error} onRetry={reload} />
        ) : (
          <ul className="cp-cart-list">
            {lines.map((l) => (
              <li key={l.id} className="cp-cart-line">
                {l.item ? <ItemVisual name={l.item.nama_barang} /> : <div className="cp-visual" />}
                <div className="cp-cart-info">
                  {l.item ? (
                    <>
                      <b>{l.item.nama_barang}</b>
                      <span className="cp-price">{rupiah(l.item.harga)}</span>
                      {l.eff === 0 ? (
                        <span className="cp-cart-warn">{t.soldOut}</span>
                      ) : (
                        <QuantityStepper value={l.eff} max={l.item.stok} onChange={(v) => shop.setQty(l.id, v, l.item!.stok)} />
                      )}
                      {l.eff < l.qty && l.eff > 0 && <span className="cp-cart-warn">{t.maxStock}</span>}
                    </>
                  ) : (
                    <b>{loading ? "…" : t.unavailable}</b>
                  )}
                </div>
                <button type="button" className="cp-icon-btn" onClick={() => shop.remove(l.id)} aria-label={t.remove}>
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}

        {lines.length > 0 && (
          <div className="cp-cart-foot">
            <div className="cp-cart-total"><span>{t.total}</span><b>{rupiah(total)}</b></div>
            <p className="cp-muted cp-cart-note">{t.cartNote}</p>
            <button type="button" className="cp-btn cp-btn-cta cp-btn-lg cp-btn-block" onClick={checkout} disabled={loading || !!error || !payable}>
              {t.checkoutNow} <ArrowRight size={18} />
            </button>
            <div className="cp-sheet-actions">
              <button type="button" className="cp-btn cp-btn-ghost" onClick={shop.clearCart}><Trash2 size={16} /> {t.clearCart}</button>
              <button type="button" className="cp-btn cp-btn-ghost" onClick={copyList} disabled={loading || !!error}><Copy size={16} /> {t.copyList}</button>
            </div>
          </div>
        )}
      </motion.aside>
    </>
  );
}
