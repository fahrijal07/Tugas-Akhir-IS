"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { LogOut, Menu, ReceiptText, ShoppingCart, User, X } from "lucide-react";
import { usePrefs } from "../../hooks/usePrefs";
import { useSession } from "../../hooks/useSession";
import { useShop } from "../../hooks/useShop";
import { PrefsControls } from "../shared/PrefsControls";
import { Logo } from "../shared/Logo";
import { SearchBox } from "./SearchBox";

export function CustomerNavbar() {
  const { t } = usePrefs();
  const { user, logout } = useSession();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(false);
  const { cartCount, openCart } = useShop();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Tutup drawer/menu dengan Escape
  useEffect(() => {
    if (!drawer && !menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawer(false);
        setMenu(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawer, menu]);

  const links = [
    { href: "/customer", label: t.home },
    { href: "/customer/catalog", label: t.catalog },
  ];
  const isActive = (href: string) =>
    href === "/customer" ? pathname === "/customer" : pathname.startsWith(href);

  return (
    <header className={scrolled ? "cp-nav cp-nav-scrolled" : "cp-nav"}>
      <div className="cp-announce">{t.announce}</div>
      <div className="cp-nav-inner">
        <Link href="/customer" className="cp-brand" aria-label="GudangKu">
          <Logo />
          <span>GudangKu</span>
        </Link>

        <nav className="cp-nav-links" aria-label="Navigasi utama">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={isActive(l.href) ? "on" : ""} aria-current={isActive(l.href) ? "page" : undefined}>
              {l.label}
              {isActive(l.href) && <motion.span layoutId="cp-nav-ind" className="cp-nav-ind" />}
            </Link>
          ))}
        </nav>

        <div className="cp-nav-search"><SearchBox /></div>

        <div className="cp-nav-right">
          <PrefsControls />
          <button type="button" className="cp-icon-btn cp-cart-toggle" onClick={openCart} aria-label={`${t.cart} (${cartCount})`}>
            <ShoppingCart size={18} />
            {cartCount > 0 && <span className="cp-cart-badge">{cartCount}</span>}
          </button>
          <div className="cp-menu-wrap">
            <button
              type="button"
              className="cp-avatar"
              onClick={() => setMenu(!menu)}
              aria-haspopup="menu"
              aria-expanded={menu}
              aria-label={t.profile}
            >
              {user.sub.charAt(0).toUpperCase()}
            </button>
            <AnimatePresence>
              {menu && (
                <>
                  <div className="cp-backdrop-clear" onClick={() => setMenu(false)} />
                  <motion.div
                    className="cp-dropdown"
                    role="menu"
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                  >
                    <div className="cp-dropdown-head">
                      <b>{user.sub}</b>
                      <span>{user.role}</span>
                    </div>
                    <Link href="/customer/profile" role="menuitem" onClick={() => setMenu(false)}>
                      <User size={16} /> {t.profile}
                    </Link>
                    <Link href="/customer/orders" role="menuitem" onClick={() => setMenu(false)}>
                      <ReceiptText size={16} /> {t.myOrders}
                    </Link>
                    <button role="menuitem" onClick={logout}>
                      <LogOut size={16} /> {t.logout}
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
          <button type="button" className="cp-icon-btn cp-hamburger" onClick={() => setDrawer(true)} aria-label={t.menu}>
            <Menu size={20} />
          </button>
        </div>
      </div>

      <motion.div className="cp-progress" style={{ scaleX: progress }} aria-hidden="true" />


      <AnimatePresence>
        {drawer && (
          <>
            <motion.div
              className="cp-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawer(false)}
            />
            <motion.aside
              className="cp-drawer"
              role="dialog"
              aria-modal="true"
              aria-label={t.menu}
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.25 }}
            >
              <div className="cp-drawer-top">
                <b>{t.menu}</b>
                <button type="button" className="cp-icon-btn" onClick={() => setDrawer(false)} aria-label={t.close}>
                  <X size={20} />
                </button>
              </div>
              <SearchBox />
              <nav className="cp-drawer-links">
                {links.map((l) => (
                  <Link key={l.href} href={l.href} className={isActive(l.href) ? "on" : ""} onClick={() => setDrawer(false)}>
                    {l.label}
                  </Link>
                ))}
                <Link href="/customer/orders" className={isActive("/customer/orders") ? "on" : ""} onClick={() => setDrawer(false)}>
                  {t.myOrders}
                </Link>
                <Link href="/customer/profile" className={isActive("/customer/profile") ? "on" : ""} onClick={() => setDrawer(false)}>
                  {t.profile}
                </Link>
              </nav>
              <button type="button" className="cp-btn cp-btn-ghost cp-btn-block" onClick={logout}>
                <LogOut size={18} /> {t.logout}
              </button>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
