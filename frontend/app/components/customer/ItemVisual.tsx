import { Package } from "lucide-react";
import { hue } from "../../lib/stock";

// Pengganti foto: data barang tidak punya gambar.
export function ItemVisual({ name, large = false }: { name: string; large?: boolean }) {
  const h = hue(name);
  return (
    <div
      className={large ? "cp-visual cp-visual-lg" : "cp-visual"}
      style={{ background: `linear-gradient(135deg, hsl(${h} 72% 52%), hsl(${(h + 45) % 360} 72% 38%))` }}
      aria-hidden="true"
    >
      <Package className="cp-visual-icon" />
      <span>{name.charAt(0).toUpperCase()}</span>
    </div>
  );
}
