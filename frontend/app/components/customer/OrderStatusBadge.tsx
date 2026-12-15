"use client";

import { usePrefs } from "../../hooks/usePrefs";
import type { OrderStatus } from "../../types/order";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { t } = usePrefs();
  const label = {
    menunggu_pembayaran: t.st_menunggu_pembayaran,
    dibayar: t.st_dibayar,
    diproses: t.st_diproses,
    dibatalkan: t.st_dibatalkan,
  }[status];
  const tone = status === "dibatalkan" ? "out" : status === "menunggu_pembayaran" ? "low" : "available";
  return <span className={`cp-badge cp-badge-${tone}`}><i />{label}</span>;
}
