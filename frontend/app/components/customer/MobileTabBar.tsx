"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, ShoppingCart, User } from "lucide-react";
import { usePrefs } from "../../hooks/usePrefs";
import { useShop } from "../../hooks/useShop";

// Navigasi bawah khusus layar kecil (ala aplikasi toko online).
export function MobileTabBar() {
  const { t } = usePrefs();
  const { cartCount, openCart } = useShop();
  const pathname = usePathname();
  const tabs = [
    { href: "/customer", label: t.home, icon: Home, on: pathname === "/customer" },
    { href: "/customer/catalog", label: t.catalog, icon: LayoutGrid, on: pathname.startsWith("/customer/catalog") || pathname.startsWith("/customer/items") },
    { href: "/customer/profile", label: t.profile, icon: User, on: pathname.startsWith("/customer/profile") },
  ];
  return (
    <nav className="cp-tabbar" aria-label="Navigasi bawah">
      {tabs.slice(0, 2).map((x) => (
        <Link key={x.href} href={x.href} className={x.on ? "on" : ""} aria-current={x.on ? "page" : undefined}>
          <x.icon size={22} /> {x.label}
        </Link>
      ))}
      <button type="button" onClick={openCart} aria-label={`${t.cart} (${cartCount})`}>
        <ShoppingCart size={22} /> {t.cart}
        {cartCount > 0 && <span className="cp-cart-badge">{cartCount}</span>}
      </button>
      <Link href={tabs[2].href} className={tabs[2].on ? "on" : ""} aria-current={tabs[2].on ? "page" : undefined}>
        <User size={22} /> {tabs[2].label}
      </Link>
    </nav>
  );
}
