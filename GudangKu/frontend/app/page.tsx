"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { PrefsProvider, usePrefs } from "./hooks/usePrefs";
import { PrefsControls } from "./components/shared/PrefsControls";
import { Logo } from "./components/shared/Logo";
import { API, decodeToken, getFlash, getToken, homeForRole, rotiShopUrl, setFlash, setToken, subscribeFlash } from "./lib/auth";

function Login() {
  const router = useRouter();
  const { t } = usePrefs();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const flash = useSyncExternalStore(subscribeFlash, getFlash, () => null);

  useEffect(() => {
    const existing = decodeToken(getToken());
    if (existing && existing.exp * 1000 > Date.now()) {
      if (existing.role === "customer") window.location.assign(rotiShopUrl(getToken() ?? ""));
      else router.replace(homeForRole(existing.role));
    }
  }, [router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(API + "/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(typeof data?.detail === "string" ? data.detail : t.badLogin);
        return;
      }
      setToken(data.access_token);
      setPassword("");
      setFlash(null);
      const payload = decodeToken(data.access_token);
      if (payload?.role === "admin") router.replace(homeForRole("admin"));
      else window.location.assign(rotiShopUrl(data.access_token));
    } catch {
      setError(t.errNetwork);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="cp cp-login">
      <section className="cp-login-art" aria-hidden="true">
        <div className="cp-orb cp-orb-a" />
        <div className="cp-orb cp-orb-b" />
        <div className="cp-cube-scene">
          <div className="cp-cube">
            <i /><i /><i /><i /><i /><i />
          </div>
        </div>
        <p>{t.heroSub}</p>
      </section>

      <main className="cp-login-main">
        <div className="cp-login-top">
          <PrefsControls />
        </div>
        <motion.form
          className="cp-login-card"
          onSubmit={onSubmit}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          <Logo size={44} />
          <h1>{t.loginTitle}</h1>
          <p className="cp-muted">{t.loginDesc}</p>

          {flash && <div className="cp-notice cp-notice-warn" role="status">{flash}</div>}
          {error && <div className="cp-notice cp-notice-bad" role="alert">{error}</div>}

          <label htmlFor="cp-u">{t.username}</label>
          <input
            id="cp-u"
            className="cp-input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
          />
          <label htmlFor="cp-p">{t.password}</label>
          <div className="cp-pw">
            <input
              id="cp-p"
              className="cp-input"
              type={showPw ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="cp-pw-eye"
              onClick={() => setShowPw(!showPw)}
              aria-label={showPw ? t.hidePw : t.showPw}
            >
              {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          <button className="cp-btn cp-btn-primary cp-btn-block" disabled={loading}>
            {loading ? <Loader2 size={18} className="cp-spin" /> : <LogIn size={18} />}
            {loading ? t.signingIn : t.signIn}
          </button>
        </motion.form>
      </main>
    </div>
  );
}

export default function Page() {
  return (
    <PrefsProvider>
      <Login />
    </PrefsProvider>
  );
}
