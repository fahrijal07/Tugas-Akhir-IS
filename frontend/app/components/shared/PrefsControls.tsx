"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { usePrefs } from "../../hooks/usePrefs";
import type { Theme } from "../../lib/i18n";

const order: Theme[] = ["light", "dark", "system"];

export function PrefsControls() {
  const { theme, setTheme, language, setLanguage, t } = usePrefs();
  const next = order[(order.indexOf(theme) + 1) % order.length];
  const Icon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;
  const label = `${t.theme}: ${t[theme]}`;
  return (
    <div className="cp-prefs">
      <button type="button" className="cp-icon-btn" onClick={() => setTheme(next)} aria-label={label} title={label}>
        <Icon size={18} />
      </button>
      <button
        type="button"
        className="cp-icon-btn cp-lang"
        onClick={() => setLanguage(language === "id" ? "en" : "id")}
        aria-label={`${t.language}: ${language.toUpperCase()}`}
        title={t.language}
      >
        {language.toUpperCase()}
      </button>
    </div>
  );
}
