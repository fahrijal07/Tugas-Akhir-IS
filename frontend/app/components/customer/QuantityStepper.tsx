"use client";

import { Minus, Plus } from "lucide-react";
import { usePrefs } from "../../hooks/usePrefs";

export function QuantityStepper({ value, min = 1, max, onChange }: { value: number; min?: number; max: number; onChange: (v: number) => void }) {
  const { t } = usePrefs();
  return (
    <div className="cp-qty" role="group" aria-label={t.quantity}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={t.decrease}>
        <Minus size={16} />
      </button>
      <output aria-live="polite">{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={t.increase}>
        <Plus size={16} />
      </button>
    </div>
  );
}
