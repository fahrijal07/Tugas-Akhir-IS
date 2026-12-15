"use client";

import Link from "next/link";
import { usePrefs } from "../../hooks/usePrefs";
import { Logo } from "../shared/Logo";

export function CustomerFooter() {
  const { t } = usePrefs();
  return (
    <footer className="cp-footer">
      <div className="cp-footer-inner">
        <div className="cp-footer-brand">
          <Logo size={32} />
          <b>GudangKu</b>
          <p className="cp-muted">{t.announce}</p>
        </div>
        <div>
          <h4>{t.catalog}</h4>
          <ul>
            <li><Link href="/customer/catalog">{t.catalogTitle}</Link></li>
            <li><Link href="/customer/catalog?status=low">{t.almostGone}</Link></li>
            <li><Link href="/customer/catalog?status=fav">{t.favorite}</Link></li>
          </ul>
        </div>
        <div>
          <h4>{t.profile}</h4>
          <ul>
            <li><Link href="/customer/orders">{t.myOrders}</Link></li>
            <li><Link href="/customer/profile">{t.profileTitle}</Link></li>
          </ul>
        </div>
      </div>
      <p className="cp-footer-copy cp-muted">{t.footer}</p>
    </footer>
  );
}
