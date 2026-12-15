"use client";

import { usePrefs } from "../../hooks/usePrefs";
import type { StockStatus } from "../../types/item";

export function StatusBadge({ status }: { status: StockStatus }) {
  const { t } = usePrefs();
  const label = status === "available" ? t.available : status === "low" ? t.low : t.out;
  return <span className={`cp-badge cp-badge-${status}`}><i />{label}</span>;
}
