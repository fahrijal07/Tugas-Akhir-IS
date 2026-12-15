"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, Loader2, QrCode } from "lucide-react";
import { usePrefs } from "../../hooks/usePrefs";
import { useSession } from "../../hooks/useSession";
import { useShop } from "../../hooks/useShop";
import { ApiError, apiFetch } from "../../lib/api";
import { rupiah } from "../../lib/stock";
import type { Order } from "../../types/order";
import { OrderStatusBadge } from "./OrderStatusBadge";
import { EmptyState, ErrorState } from "./StateMessage";

type State =
  | { kind: "loading" }
  | { kind: "ok"; order: Order }
  | { kind: "notfound" }
  | { kind: "error"; error: "network" | "load" };

export function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, language } = usePrefs();
  const { expire } = useSession();
  const shop = useShop();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [nonce, setNonce] = useState(0);
  const [busy, setBusy] = useState<"pay" | "cancel" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch<Order>(`/orders/${encodeURIComponent(id)}`)
      .then((order) => !cancelled && setState({ kind: "ok", order }))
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

  async function act(kind: "pay" | "cancel") {
    setBusy(kind);
    setActionError(null);
    try {
      const order = await apiFetch<Order>(`/orders/${encodeURIComponent(id)}/${kind}`, { method: "POST" });
      setState({ kind: "ok", order });
      shop.notify(kind === "pay" ? t.paidMsg : t.cancelledMsg);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return expire();
      setActionError(e instanceof ApiError && e.status !== 0 ? e.message : t.errNetwork);
    } finally {
      setBusy(null);
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      shop.notify(t.copied);
    } catch {}
  }

  const back = (
    <Link href="/customer/orders" className="cp-link-btn"><ArrowLeft size={16} /> {t.backToOrders}</Link>
  );

  return (
    <section className="cp-section">
      <div className="cp-back">{back}</div>
      {state.kind === "loading" && <div className="cp-skel cp-skel-detail" aria-busy="true" />}
      {state.kind === "notfound" && <EmptyState message={t.orderNotFound} action={back} />}
      {state.kind === "error" && <ErrorState kind={state.error} onRetry={retry} />}
      {state.kind === "ok" && (() => {
        const o = state.order;
        const cancelled = o.status === "dibatalkan";
        const paidStep = o.status === "dibayar" || o.status === "diproses";
        const steps = [
          { label: t.stepCreated, done: true },
          o.metode_bayar === "cod"
            ? { label: t.stepProcessed, done: o.status === "diproses" }
            : { label: t.stepPaid, done: paidStep },
        ];
        return (
          <div className="cp-order">
            <div className="cp-order-head">
              <div>
                <h1>{t.orderNo} #{o.id}</h1>
                <p className="cp-muted">{t.orderedOn} {new Date(o.created_at).toLocaleString(language === "id" ? "id-ID" : "en-US")}</p>
              </div>
              <OrderStatusBadge status={o.status} />
            </div>
            <div className="cp-sim-banner" role="note">{t.simBanner}</div>

            {!cancelled && (
              <ol className="cp-steps" aria-label="Status">
                {steps.map((s) => (
                  <li key={s.label} className={s.done ? "done" : ""}>
                    <span>{s.done ? <Check size={16} /> : ""}</span>{s.label}
                  </li>
                ))}
              </ol>
            )}

            {o.status === "menunggu_pembayaran" && (
              <div className="cp-panel cp-pay">
                <p>{o.metode_bayar === "qris" ? t.payInstrQris : t.payInstrTransfer}</p>
                {o.metode_bayar === "qris" && <div className="cp-qr" role="img" aria-label={t.qr}><QrCode size={96} /></div>}
                <div className="cp-pay-grid">
                  <div>
                    <small className="cp-muted">{t.paymentCode}</small>
                    <button type="button" className="cp-code" onClick={() => copy(o.kode_pembayaran)} aria-label={`${t.copyList}: ${o.kode_pembayaran}`}>
                      {o.kode_pembayaran} <Copy size={14} />
                    </button>
                  </div>
                  <div>
                    <small className="cp-muted">{t.amountDue}</small>
                    <b className="cp-pay-amount">{rupiah(o.total)}</b>
                  </div>
                </div>
                {actionError && <div className="cp-notice cp-notice-bad" role="alert">{actionError}</div>}
                <div className="cp-sheet-actions cp-sheet-actions-start">
                  <button type="button" className="cp-btn cp-btn-cta" onClick={() => act("pay")} disabled={busy !== null}>
                    {busy === "pay" && <Loader2 size={16} className="cp-spin" />}
                    {busy === "pay" ? t.paying : t.payNow}
                  </button>
                  <button type="button" className="cp-btn cp-btn-ghost" onClick={() => act("cancel")} disabled={busy !== null}>
                    {busy === "cancel" ? t.cancelling : t.cancelOrder}
                  </button>
                </div>
                <small className="cp-muted">{t.cancelNote}</small>
              </div>
            )}
            {o.status === "diproses" && <div className="cp-notice cp-notice-warn">{t.payInstrCod}</div>}

            <div className="cp-order-cols">
              <div className="cp-panel">
                <h3>{t.itemsLabel}</h3>
                <ul className="cp-order-items">
                  {o.items.map((l) => (
                    <li key={l.item_id}>
                      <span>{l.nama_barang} <span className="cp-muted">× {l.qty}</span></span>
                      <b>{rupiah(l.harga * l.qty)}</b>
                    </li>
                  ))}
                </ul>
                <div className="cp-cart-total"><span>{t.total}</span><b>{rupiah(o.total)}</b></div>
              </div>
              <div className="cp-panel">
                <h3>{t.recipient}</h3>
                <p><b>{o.nama_penerima}</b></p>
                <p className="cp-muted">{o.telepon}</p>
                <p className="cp-muted">{o.alamat}</p>
                <h3>{t.payment}</h3>
                <p>{{ transfer: t.payTransfer, qris: t.payQris, cod: t.payCod }[o.metode_bayar]}</p>
              </div>
            </div>
          </div>
        );
      })()}
    </section>
  );
}
