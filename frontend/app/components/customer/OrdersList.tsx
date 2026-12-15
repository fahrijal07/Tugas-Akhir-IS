"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, ReceiptText } from "lucide-react";
import { usePrefs } from "../../hooks/usePrefs";
import { useSession } from "../../hooks/useSession";
import { ApiError, apiFetch } from "../../lib/api";
import { rupiah } from "../../lib/stock";
import type { Order } from "../../types/order";
import { GridSkeleton } from "./ProductGrid";
import { OrderStatusBadge } from "./OrderStatusBadge";
import { EmptyState, ErrorState } from "./StateMessage";

type State = { kind: "loading" } | { kind: "ok"; orders: Order[] } | { kind: "error"; error: "network" | "load" };

export function OrdersList() {
  const { t, language } = usePrefs();
  const { expire } = useSession();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    apiFetch<Order[]>("/orders")
      .then((orders) => !cancelled && setState({ kind: "ok", orders }))
      .catch((e) => {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 401) return expire();
        setState({ kind: "error", error: e instanceof ApiError && e.status === 0 ? "network" : "load" });
      });
    return () => {
      cancelled = true;
    };
  }, [nonce, expire]);

  return (
    <section className="cp-section">
      <div className="cp-page-head">
        <h1>{t.myOrders}</h1>
      </div>
      {state.kind === "loading" && <GridSkeleton count={3} />}
      {state.kind === "error" && (
        <ErrorState kind={state.error} onRetry={() => { setState({ kind: "loading" }); setNonce((n) => n + 1); }} />
      )}
      {state.kind === "ok" && state.orders.length === 0 && (
        <EmptyState message={t.ordersEmpty} action={<Link href="/customer/catalog" className="cp-btn cp-btn-primary">{t.explore}</Link>} />
      )}
      {state.kind === "ok" && state.orders.length > 0 && (
        <ul className="cp-orders">
          {state.orders.map((o) => (
            <li key={o.id}>
              <Link href={`/customer/orders/${o.id}`} className="cp-order-card">
                <ReceiptText size={22} aria-hidden="true" />
                <div>
                  <b>{t.orderNo} #{o.id}</b>
                  <span className="cp-muted">
                    {new Date(o.created_at).toLocaleDateString(language === "id" ? "id-ID" : "en-US")} · {o.items.reduce((n, l) => n + l.qty, 0)} {t.units}
                  </span>
                </div>
                <OrderStatusBadge status={o.status} />
                <b className="cp-price">{rupiah(o.total)}</b>
                <ChevronRight size={18} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
