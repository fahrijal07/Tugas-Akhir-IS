"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LogOut, ReceiptText } from "lucide-react";
import { usePrefs } from "../../hooks/usePrefs";
import { useSession } from "../../hooks/useSession";
import { ApiError, apiFetch } from "../../lib/api";
import type { Theme } from "../../lib/i18n";

type Me = { username: string; role: string };

export function CustomerProfile() {
  const { t, theme, setTheme, language, setLanguage } = usePrefs();
  const { user, logout, expire } = useSession();
  const [me, setMe] = useState<Me>({ username: user.sub, role: user.role });
  const [error, setError] = useState(false);

  // Data profil resmi dari /me; 401 -> sesi berakhir.
  useEffect(() => {
    let cancelled = false;
    apiFetch<Me>("/me")
      .then((r) => !cancelled && setMe(r))
      .catch((e) => {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 401) expire();
        else setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [expire]);

  const themes: Theme[] = ["light", "dark", "system"];

  return (
    <section className="cp-section cp-profile">
      <div className="cp-page-head">
        <h1>{t.profileTitle}</h1>
        <p className="cp-muted">{t.readOnly}</p>
      </div>

      <div className="cp-panel cp-profile-head">
        <div className="cp-avatar cp-avatar-lg">{me.username.charAt(0).toUpperCase()}</div>
        <div>
          <h2>{me.username}</h2>
          <span className="cp-role">{me.role}</span>
        </div>
      </div>

      {error && <div className="cp-notice cp-notice-warn" role="alert">{t.errLoad}</div>}

      <div className="cp-panel">
        <h3>{t.account}</h3>
        <dl className="cp-facts">
          <div><dt>{t.username}</dt><dd>{me.username}</dd></div>
          <div><dt>{t.role}</dt><dd>{me.role}</dd></div>
        </dl>
      </div>

      <div className="cp-panel">
        <h3>{t.preferences}</h3>
        <h4>{t.theme}</h4>
        <div className="cp-chips">
          {themes.map((x) => (
            <button key={x} type="button" className={theme === x ? "cp-chip on" : "cp-chip"} aria-pressed={theme === x} onClick={() => setTheme(x)}>
              {t[x]}
            </button>
          ))}
        </div>
        <h4>{t.language}</h4>
        <div className="cp-chips">
          {(["id", "en"] as const).map((x) => (
            <button key={x} type="button" className={language === x ? "cp-chip on" : "cp-chip"} aria-pressed={language === x} onClick={() => setLanguage(x)}>
              {x === "id" ? "Bahasa Indonesia" : "English"}
            </button>
          ))}
        </div>
      </div>

      <Link href="/customer/orders" className="cp-btn cp-btn-ghost"><ReceiptText size={18} /> {t.myOrders}</Link>

      <button type="button" className="cp-btn cp-btn-danger" onClick={logout}>
        <LogOut size={18} /> {t.logout}
      </button>
    </section>
  );
}
