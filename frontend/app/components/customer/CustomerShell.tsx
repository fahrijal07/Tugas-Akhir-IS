"use client";

import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { PrefsProvider, usePrefs } from "../../hooks/usePrefs";
import { SessionContext } from "../../hooks/useSession";
import { ShopProvider, useShop } from "../../hooks/useShop";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { dict } from "../../lib/i18n";
import { CustomerNavbar } from "./CustomerNavbar";
import { CartDrawer } from "./CartDrawer";
import { CustomerFooter } from "./CustomerFooter";
import { MobileTabBar } from "./MobileTabBar";

function ShopOverlays() {
  const { cartOpen, closeCart } = useShop();
  return <AnimatePresence>{cartOpen && <CartDrawer onClose={closeCart} />}</AnimatePresence>;
}

function Inner({ children }: { children: React.ReactNode }) {
  const { t, language } = usePrefs();
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const { user, logout, expire } = useAuthGuard("customer", dict[language].sessionExpired);

  if (!user) {
    return (
      <div className="cp cp-boot" role="status" aria-label="Loading">
        <span className="cp-dots"><i /><i /><i /></span>
      </div>
    );
  }

  return (
    <SessionContext.Provider value={{ user, logout, expire }}>
      <ShopProvider username={user.sub}>
      <div className="cp">
        <a href="#cp-main" className="cp-skip">{t.skip}</a>
        <CustomerNavbar />
        {/* Transisi masuk saja: exit animation + App Router menampilkan dua halaman sekaligus. */}
        <motion.main
          id="cp-main"
          key={pathname}
          className="cp-main"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
        >
          {children}
        </motion.main>
        <CustomerFooter />
        <MobileTabBar />
        <ShopOverlays />
      </div>
      </ShopProvider>
    </SessionContext.Provider>
  );
}

export function CustomerShell({ children }: { children: React.ReactNode }) {
  return (
    <PrefsProvider>
      <Inner>{children}</Inner>
    </PrefsProvider>
  );
}
