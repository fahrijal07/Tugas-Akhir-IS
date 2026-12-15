"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Banknote, Building2, Loader2, QrCode, ShieldCheck } from "lucide-react";
import { usePrefs } from "../../hooks/usePrefs";
import { useItems } from "../../hooks/useItems";
import { useShop } from "../../hooks/useShop";
import { useSession } from "../../hooks/useSession";
import { ApiError, apiFetch } from "../../lib/api";
import { rupiah } from "../../lib/stock";
import type { Order, PaymentMethod } from "../../types/order";
import { ItemVisual } from "./ItemVisual";
import { GridSkeleton } from "./ProductGrid";
import { EmptyState, ErrorState } from "./StateMessage";

const PHONE = /^[0-9+ -]{5,20}$/;

export function CheckoutView() {
  const { t } = usePrefs();
  const router = useRouter();
  const shop = useShop();
  const { expire } = useSession();
  const { items, loading, error, reload } = useItems();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("transfer");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Jumlah dibatasi stok terbaru; server tetap memvalidasi ulang.
  const lines = Object.entries(shop.cart)
    .map(([id, qty]) => {
      const item = items.find((i) => i.id === Number(id));
      return { id: Number(id), item, qty: item ? Math.min(qty, item.stok) : 0 };
    })
    .filter((l) => l.item && l.qty > 0);
  const total = lines.reduce((sum, l) => sum + l.item!.harga * l.qty, 0);

  const methods: { key: PaymentMethod; label: string; desc: string; icon: typeof Banknote }[] = [
    { key: "transfer", label: t.payTransfer, desc: t.payTransferDesc, icon: Building2 },
    { key: "qris", label: t.payQris, desc: t.payQrisDesc, icon: QrCode },
    { key: "cod", label: t.payCod, desc: t.payCodDesc, icon: Banknote },
  ];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setFormError(t.errName);
    if (!PHONE.test(phone.trim())) return setFormError(t.errPhone);
    if (address.trim().length < 5) return setFormError(t.errAddress);
    setFormError(null);
    setSubmitting(true);
    try {
      const order = await apiFetch<Order>("/orders", {
        method: "POST",
        body: JSON.stringify({
          items: lines.map((l) => ({ item_id: l.id, qty: l.qty })),
          nama_penerima: name.trim(),
          telepon: phone.trim(),
          alamat: address.trim(),
          metode_bayar: method,
        }),
      });
      setDone(true);
      shop.clearCart();
      router.push(`/customer/orders/${order.id}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return expire();
      const network = err instanceof ApiError && err.status === 0;
      setFormError(network ? t.errNetwork : err instanceof ApiError && err.status !== 422 ? err.message : t.errOrder);
      setSubmitting(false);
    }
  }

  return (
    <section className="cp-section">
      <div className="cp-page-head">
        <h1>{t.checkoutTitle}</h1>
      </div>
      <div className="cp-sim-banner" role="note"><ShieldCheck size={18} /> {t.simBanner}</div>

      {loading ? (
        <GridSkeleton count={2} />
      ) : error ? (
        <ErrorState kind={error} onRetry={reload} />
      ) : done ? (
        <div className="cp-state" role="status"><Loader2 className="cp-spin" /></div>
      ) : lines.length === 0 ? (
        <EmptyState
          message={t.cartEmptyCheckout}
          action={<Link href="/customer/catalog" className="cp-btn cp-btn-primary">{t.explore}</Link>}
        />
      ) : (
        <form className="cp-checkout" onSubmit={submit} noValidate>
          <div className="cp-checkout-main">
            <div className="cp-panel">
              <h3>{t.shippingInfo}</h3>
              <label htmlFor="co-name">{t.recipientName}</label>
              <input id="co-name" className="cp-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={100} required />
              <label htmlFor="co-phone">{t.phone}</label>
              <input id="co-phone" className="cp-input" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" inputMode="tel" maxLength={20} required />
              <label htmlFor="co-address">{t.address}</label>
              <textarea id="co-address" className="cp-input cp-textarea" value={address} onChange={(e) => setAddress(e.target.value)} autoComplete="street-address" maxLength={300} rows={3} required />
            </div>

            <fieldset className="cp-panel cp-fieldset">
              <legend><h3>{t.paymentMethod}</h3></legend>
              {methods.map((m) => (
                <label key={m.key} className={method === m.key ? "cp-method on" : "cp-method"}>
                  <input type="radio" name="method" value={m.key} checked={method === m.key} onChange={() => setMethod(m.key)} />
                  <m.icon size={22} aria-hidden="true" />
                  <span><b>{m.label}</b><small>{m.desc}</small></span>
                </label>
              ))}
            </fieldset>
          </div>

          <aside className="cp-panel cp-summary">
            <h3>{t.orderSummary}</h3>
            <ul className="cp-summary-list">
              {lines.map((l) => (
                <li key={l.id}>
                  <ItemVisual name={l.item!.nama_barang} />
                  <div>
                    <b>{l.item!.nama_barang}</b>
                    <span className="cp-muted">{l.qty} × {rupiah(l.item!.harga)}</span>
                  </div>
                  <b>{rupiah(l.item!.harga * l.qty)}</b>
                </li>
              ))}
            </ul>
            <div className="cp-cart-total"><span>{t.total}</span><b>{rupiah(total)}</b></div>
            {formError && <div className="cp-notice cp-notice-bad" role="alert">{formError}</div>}
            <button className="cp-btn cp-btn-cta cp-btn-lg cp-btn-block" disabled={submitting}>
              {submitting && <Loader2 size={18} className="cp-spin" />}
              {submitting ? t.placing : t.placeOrder}
            </button>
          </aside>
        </form>
      )}
    </section>
  );
}
