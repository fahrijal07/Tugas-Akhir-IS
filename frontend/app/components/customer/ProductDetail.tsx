"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowLeft, ShoppingCart } from "lucide-react";
import { usePrefs } from "../../hooks/usePrefs";
import { useSession } from "../../hooks/useSession";
import { useShop } from "../../hooks/useShop";
import { ApiError, apiFetch } from "../../lib/api";
import { rupiah, stockStatus } from "../../lib/stock";
import type { Item } from "../../types/item";
import { FavoriteButton } from "./FavoriteButton";
import { ItemVisual } from "./ItemVisual";
import { QuantityStepper } from "./QuantityStepper";
import { StatusBadge } from "./StatusBadge";
import { EmptyState, ErrorState } from "./StateMessage";

type Result = { item_id: number; item: Omit<Item, "id"> };
type State =
  | { kind: "loading" }
  | { kind: "ok"; item: Item }
  | { kind: "notfound" }
  | { kind: "error"; error: "network" | "load" };

export function ProductDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t } = usePrefs();
  const { expire } = useSession();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [nonce, setNonce] = useState(0);
  const [qty, setQty] = useState(1);
  const shop = useShop();

  useEffect(() => {
    let cancelled = false;
    apiFetch<Result>(`/items/${encodeURIComponent(id)}`)
      .then((r) => !cancelled && setState({ kind: "ok", item: { id: r.item_id, ...r.item } }))
      .catch((e) => {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 401) return expire();
        if (e instanceof ApiError && (e.status === 404 || e.status === 422)) return setState({ kind: "notfound" });
        setState({ kind: "error", error: e instanceof ApiError && e.status === 0 ? "network" : "load" });
      });
    return () => {
      cancelled = true;
    };
  }, [id, nonce, expire]);

  const retry = useCallback(() => {
    setState({ kind: "loading" });
    setNonce((n) => n + 1);
  }, []);

  const back = (
    <Link href="/customer/catalog" className="cp-link-btn">
      <ArrowLeft size={16} /> {t.back}
    </Link>
  );

  return (
    <section className="cp-section">
      <div className="cp-back">{back}</div>

      {state.kind === "loading" && (
        <div className="cp-detail" aria-busy="true">
          <div className="cp-skel cp-skel-detail" />
          <div>
            <div className="cp-skel cp-skel-line" />
            <div className="cp-skel cp-skel-line cp-skel-short" />
          </div>
        </div>
      )}
      {state.kind === "notfound" && <EmptyState message={t.notFound} action={back} />}
      {state.kind === "error" && <ErrorState kind={state.error} onRetry={retry} />}
      {state.kind === "ok" && (
        <motion.article
          className="cp-detail"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        >
          <ItemVisual name={state.item.nama_barang} large />
          <div className="cp-detail-info">
            <StatusBadge status={stockStatus(state.item.stok)} />
            <h1>{state.item.nama_barang}</h1>
            <p className="cp-detail-price">{rupiah(state.item.harga)}</p>
            <dl className="cp-facts">
              <div><dt>{t.stock}</dt><dd>{state.item.stok} {t.units}</dd></div>
              <div><dt>ID</dt><dd>#{state.item.id}</dd></div>
            </dl>
            <div className="cp-buy-row cp-buy-sticky">
              <QuantityStepper
                value={Math.min(qty, Math.max(1, state.item.stok - shop.qtyOf(state.item.id)))}
                max={Math.max(1, state.item.stok - shop.qtyOf(state.item.id))}
                onChange={setQty}
              />
              <button
                type="button"
                className="cp-btn cp-btn-cta cp-btn-lg"
                disabled={state.item.stok - shop.qtyOf(state.item.id) <= 0}
                onClick={() => {
                  const it = state.item;
                  shop.add(it.id, it.stok, Math.min(qty, it.stok - shop.qtyOf(it.id)));
                  shop.notify(`${t.added}: ${it.nama_barang}`);
                }}
              >
                <ShoppingCart size={18} /> {t.addToCart}
              </button>
              <FavoriteButton id={state.item.id} />
            </div>
            {shop.qtyOf(state.item.id) > 0 && <p className="cp-muted">{shop.qtyOf(state.item.id)} {t.inCart}</p>}
            <h2>{t.description}</h2>
            <p className="cp-detail-desc">{state.item.keterangan || t.noDesc}</p>
          </div>
        </motion.article>
      )}
    </section>
  );
}
