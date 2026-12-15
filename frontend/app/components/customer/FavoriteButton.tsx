"use client";

import { Heart } from "lucide-react";
import { usePrefs } from "../../hooks/usePrefs";
import { useShop } from "../../hooks/useShop";

export function FavoriteButton({ id, className = "" }: { id: number; className?: string }) {
  const { t } = usePrefs();
  const { isFav, toggleFav } = useShop();
  const on = isFav(id);
  return (
    <button
      type="button"
      className={`cp-fav ${on ? "on" : ""} ${className}`}
      onClick={() => toggleFav(id)}
      aria-pressed={on}
      aria-label={on ? t.removeFav : t.addFav}
      title={on ? t.removeFav : t.addFav}
    >
      <Heart size={18} fill={on ? "currentColor" : "none"} />
    </button>
  );
}
