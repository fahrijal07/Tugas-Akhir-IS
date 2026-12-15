"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { dict, type Dict, type Language, type Theme } from "../lib/i18n";

type Prefs = {
  theme: Theme;
  language: Language;
  setTheme: (t: Theme) => void;
  setLanguage: (l: Language) => void;
  t: Dict;
};

const PrefsContext = createContext<Prefs | null>(null);

// Memakai kunci localStorage yang sama dengan halaman Admin.
const listeners = new Set<() => void>();
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
  listeners.forEach((l) => l());
}
function readTheme(): Theme {
  try {
    const v = localStorage.getItem("app_theme");
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}
function readLanguage(): Language {
  try {
    return localStorage.getItem("app_language") === "en" ? "en" : "id";
  } catch {
    return "id";
  }
}

export function PrefsProvider({ children }: { children: React.ReactNode }) {
  // Server & hydration memakai default; nilai tersimpan dibaca setelah hydrate.
  const theme = useSyncExternalStore(subscribe, readTheme, () => "system" as Theme);
  const language = useSyncExternalStore(subscribe, readLanguage, () => "id" as Language);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = language;
  }, [theme, language]);

  const setTheme = useCallback((t: Theme) => save("app_theme", t), []);
  const setLanguage = useCallback((l: Language) => save("app_language", l), []);

  const value = useMemo(
    () => ({ theme, language, setTheme, setLanguage, t: dict[language] as Dict }),
    [theme, language, setTheme, setLanguage]
  );
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePrefs() {
  const ctx = useContext(PrefsContext);
  if (!ctx) throw new Error("usePrefs harus dipakai di dalam PrefsProvider");
  return ctx;
}
