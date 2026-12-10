"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const API =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL) || "http://127.0.0.1:8000";

// ====== SESUAIKAN DENGAN /docs (POST /items > Request body) ======
// key   = nama field di backend (harus sama persis)
// label = tulisan yang tampil di layar (bebas)
const FIELDS = [
  { key: "nama_barang", label: "Nama Barang", type: "text", placeholder: "Contoh: Roti Keju" },
  { key: "stok", label: "Stok", type: "number", placeholder: "Jumlah stok" },
  { key: "harga", label: "Harga (Rp)", type: "number", placeholder: "Harga barang" },
  { key: "keterangan", label: "Keterangan", type: "text", placeholder: "Keterangan singkat" },
];
const NAME_KEY = "nama_barang";
const STOCK_KEY = "stok";
const LOW_STOCK = 5; // stok <= angka ini dianggap menipis
const ITEMS_URL = "/items";

const MAX_TIMEOUT_MS = 2_147_483_647;
const PRESET_MINUTES = [1, 5, 15, 30, 60];

type Item = { id: number; [key: string]: string | number | null };
type Form = Record<string, string>;
type Notice = { text: string; error: boolean } | null;
type LogoutMode = "minutes" | "unlimited";
type Theme = "light" | "dark" | "system";
type Language = "id" | "en";

const emptyForm: Form = Object.fromEntries(FIELDS.map((f) => [f.key, ""]));
const text = {
  id: {
    loginTitle: "Masuk ke Gudang",
    loginDescription: "Kelola stok barang dari satu tempat.",
    processing: "Memproses...",
    login: "Masuk",
    dashboard: "Dashboard",
    dataForm: "Form Isian Data",
    settings: "Pengaturan",
    stockStatus: "Status stok",
    allStockSafe: "Semua stok masih aman.",
    outOfStock: "barang habis",
    lowStock: "barang menipis",
    logout: "Keluar",
    dashboardTitle: "Dashboard Data Item",
    dashboardDescription: "Ringkasan dan daftar lengkap data yang tersimpan di server",
    formTitle: "Form Entri & Edit Data",
    formDescription: "Kelola data secara real-time",
    settingsDescription: "Atur preferensi website dan durasi auto-logout sesi aktif",
    totalRecords: "Total Record",
    data: "Data",
    selectedId: "Selected ID",
    apiConnection: "Koneksi API",
    checking: "Mengecek...",
    connected: "Terhubung",
    disconnected: "Terputus",
    dataList: "Daftar Data",
    refreshTable: "Refresh Table",
    searchItem: "Cari nama barang...",
    sort: "Urutkan",
    sortById: "Urutkan: ID",
    sortName: "Nama (A-Z)",
    sortStock: "Stok (sedikit ke banyak)",
    sortPrice: "Harga (murah ke mahal)",
    actions: "Aksi",
    noData: "Belum ada data. Tambahkan lewat Form Isian Data.",
    itemNotFound: "Barang tidak ditemukan.",
    out: "Habis",
    low: "Menipis",
    editInForm: "Edit di Form",
    jsonPreview: "Preview JSON Selected Item (ID",
    clickRow: "Klik salah satu baris untuk melihat datanya.",
    targetId: "Target ID",
    registered: "ID Sudah Terdaftar",
    notRegistered: "ID Belum Terdaftar",
    enterId: "Masukkan ID...",
    loadData: "Muat Data (GET)",
    itemEditor: "Input / Edit Data Item",
    clearForm: "Kosongkan Form",
    addNew: "Tambah Baru (POST)",
    update: "Perbarui (PUT)",
    delete: "Hapus Data",
    preferences: "Preferensi Website",
    theme: "Tema",
    language: "Bahasa",
    light: "Terang",
    dark: "Gelap",
    system: "Sistem",
    autoLogoutSettings: "Pengaturan Auto-Logout",
    active: "Aktif:",
    minutes: "Menit",
    customMinutes: "Jumlah menit kustom (contoh: 10)",
    customMinutesLabel: "Menit kustom auto-logout",
    applyMinutes: "Terapkan Menit",
    backToDashboard: "Kembali ke Dashboard",
    itemName: "Nama Barang",
    stock: "Stok",
    description: "Keterangan",
    itemNamePlaceholder: "Contoh: Roti Keju",
    stockPlaceholder: "Jumlah stok",
    pricePlaceholder: "Harga barang",
    descriptionPlaceholder: "Keterangan singkat",
    sessionExpired: "Sesi habis. Silakan login lagi.",
    sessionExpiredMinutes: "Sesi habis ({minutes} menit). Silakan login lagi.",
  },
  en: {
    loginTitle: "Sign in to Gudangku",
    loginDescription: "Manage your inventory in one place.",
    processing: "Signing in...",
    login: "Sign in",
    dashboard: "Dashboard",
    dataForm: "Item Form",
    settings: "Settings",
    stockStatus: "Stock status",
    allStockSafe: "All stock levels are healthy.",
    outOfStock: "out of stock",
    lowStock: "low-stock item(s)",
    logout: "Sign out",
    dashboardTitle: "Item Dashboard",
    dashboardDescription: "Summary and complete list of data stored on the server",
    formTitle: "Add & Edit Items",
    formDescription: "Manage data in real time",
    settingsDescription: "Manage app preferences and active session auto-logout",
    totalRecords: "Total Records",
    data: "Items",
    selectedId: "Selected ID",
    apiConnection: "API Connection",
    checking: "Checking...",
    connected: "Connected",
    disconnected: "Disconnected",
    dataList: "Item List",
    refreshTable: "Refresh table",
    searchItem: "Search item name...",
    sort: "Sort",
    sortById: "Sort: ID",
    sortName: "Name (A-Z)",
    sortStock: "Stock (low to high)",
    sortPrice: "Price (low to high)",
    actions: "Actions",
    noData: "No data yet. Add items using the item form.",
    itemNotFound: "No items found.",
    out: "Out",
    low: "Low",
    editInForm: "Edit item",
    jsonPreview: "Selected item JSON preview (ID",
    clickRow: "Select a row to view its data.",
    targetId: "Target ID",
    registered: "ID is registered",
    notRegistered: "ID is not registered",
    enterId: "Enter ID...",
    loadData: "Load data (GET)",
    itemEditor: "Add / Edit Item",
    clearForm: "Clear form",
    addNew: "Add new (POST)",
    update: "Update (PUT)",
    delete: "Delete item",
    preferences: "App Preferences",
    theme: "Theme",
    language: "Language",
    light: "Light",
    dark: "Dark",
    system: "System",
    autoLogoutSettings: "Auto-Logout Settings",
    active: "Active:",
    minutes: "Minutes",
    customMinutes: "Custom duration in minutes (e.g. 10)",
    customMinutesLabel: "Custom auto-logout minutes",
    applyMinutes: "Apply duration",
    backToDashboard: "Back to dashboard",
    itemName: "Item Name",
    stock: "Stock",
    description: "Description",
    itemNamePlaceholder: "Example: Cheese Bread",
    stockPlaceholder: "Stock quantity",
    pricePlaceholder: "Item price",
    descriptionPlaceholder: "Short description",
    sessionExpired: "Session expired. Please sign in again.",
    sessionExpiredMinutes: "Session expired ({minutes} minutes). Please sign in again.",
  },
} as const;
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const hue = (s: string) => {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
};

function JsonView({ obj }: { obj: Item }) {
  const entries = Object.entries(obj);
  return (
    <pre>
      {"{\n"}
      {entries.map(([k, v], i) => (
        <span key={k}>
          {"  "}
          <span className="jk">{`"${k}"`}</span>
          {": "}
          <span className={typeof v === "number" ? "jn" : "js"}>{JSON.stringify(v)}</span>
          {i < entries.length - 1 ? "," : ""}
          {"\n"}
        </span>
      ))}
      {"}"}
    </pre>
  );
}

export default function Home() {
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === "undefined") return "system";
    const savedTheme = window.localStorage.getItem("app_theme");
    return savedTheme === "light" || savedTheme === "dark" ? savedTheme : "system";
  });
  const [language, setLanguage] = useState<Language>(() => {
    if (typeof window === "undefined") return "id";
    return window.localStorage.getItem("app_language") === "en" ? "en" : "id";
  });
  const [view, setView] = useState<"dashboard" | "form" | "settings">("dashboard");
  const [items, setItems] = useState<Item[]>([]);
  const [online, setOnline] = useState<boolean | null>(null);
  const [selected, setSelected] = useState<Item | null>(null);
  const [targetId, setTargetId] = useState("");
  const [idStatus, setIdStatus] = useState<"unknown" | "found" | "missing">("unknown");
  const [form, setForm] = useState<Form>(emptyForm);
  const [notice, setNotice] = useState<Notice>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("id");

  // State pengaturan auto-logout (menit atau unlimited)
  const [logoutMode, setLogoutMode] = useState<LogoutMode>("minutes");
  const [logoutMinutes, setLogoutMinutes] = useState<number>(5);
  const [minutesInput, setMinutesInput] = useState<string>("5");
  const [sessionStart, setSessionStart] = useState<number>(0);

  const notify = useCallback((text: string, error = false) => {
    setNotice({ text, error });
    setTimeout(() => setNotice(null), 3500);
  }, []);

  useEffect(() => {
    localStorage.removeItem("token"); // hapus token lama, wajib login tiap refresh
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem("app_theme", theme);
    localStorage.setItem("app_language", language);
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = language;
  }, [ready, theme, language]);

  const t = text[language];
  const fieldLabel = (key: string) => {
    if (key === "nama_barang") return t.itemName;
    if (key === "stok") return t.stock;
    if (key === "harga") return language === "id" ? "Harga (Rp)" : "Price";
    return t.description;
  };
  const fieldPlaceholder = (key: string) => {
    if (key === "nama_barang") return t.itemNamePlaceholder;
    if (key === "stok") return t.stockPlaceholder;
    if (key === "harga") return t.pricePlaceholder;
    return t.descriptionPlaceholder;
  };

  const who = useMemo(() => {
    try {
      const p = JSON.parse(atob((token ?? "").split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      return String(p.sub ?? "admin");
    } catch {
      return "admin";
    }
  }, [token]);

  // Muat preferensi auto-logout berdasarkan akun yang login
  useEffect(() => {
    if (!token) {
      setSessionStart(0);
      return;
    }
    const savedMode = (localStorage.getItem(`logout_mode_${who}`) as LogoutMode | null) || "minutes";
    const rawMin = Number(localStorage.getItem(`logout_minutes_${who}`));
    const savedMin = Number.isFinite(rawMin) && rawMin > 0 ? Math.floor(rawMin) : 5;

    setLogoutMode(savedMode);
    setLogoutMinutes(savedMin);
    setMinutesInput(String(savedMin));
    setSessionStart(Date.now());
  }, [token, who]);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    setToken(null);
    setItems([]);
    setSelected(null);
    setSessionStart(0);
    setView("dashboard");
  }, []);

  // Logout otomatis sesuai pengaturan menit atau unlimited
  useEffect(() => {
    if (!token || !sessionStart) return;
    if (logoutMode === "unlimited") return;

    const durationMs = Math.max(1, logoutMinutes) * 60_000;
    const sisa = sessionStart + durationMs - Date.now();

    const keluar = () => {
      logout();
      setNotice({
        text: text[language].sessionExpiredMinutes.replace("{minutes}", String(logoutMinutes)),
        error: true,
      });
      setTimeout(() => setNotice(null), 6000);
    };

    if (sisa <= 0) {
      keluar();
      return;
    }

    const t = setTimeout(keluar, Math.min(sisa, MAX_TIMEOUT_MS));
    return () => clearTimeout(t);
  }, [token, sessionStart, logoutMode, logoutMinutes, logout, language]);

  // Semua request ke backend lewat sini (otomatis bawa token JWT)
  const request = useCallback(
    async (path: string, options: RequestInit = {}) => {
      const res = await fetch(API + path, {
        ...options,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        logout();
        throw new Error(t.sessionExpired);
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const d = data?.detail;
        throw new Error(
          typeof d === "string"
            ? d
            : res.status === 403
            ? language === "id" ? "Akses ditolak: role akun ini tidak cukup." : "Access denied: this account role is insufficient."
            : `Error ${res.status}`
        );
      }
      return data;
    },
    [token, logout, t.sessionExpired, language]
  );

  // ===== GET semua =====
  const loadItems = useCallback(async () => {
    try {
      const data = await request(ITEMS_URL);
      setItems(Array.isArray(data) ? data : data?.items ?? data?.data ?? []);
      setOnline(true);
    } catch (e) {
      setOnline(false);
      notify(e instanceof Error ? e.message : language === "id" ? "Gagal memuat data." : "Failed to load items.", true);
    }
  }, [request, notify, language]);

  useEffect(() => {
    if (token) loadItems();
  }, [token, loadItems]);

  // ===== LOGIN =====
  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      let res = await fetch(API + "/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (res.status === 422) {
        res = await fetch(API + "/login", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ username, password }),
        });
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(typeof data.detail === "string"
          ? data.detail
          : language === "id" ? "Username atau password salah." : "Incorrect username or password.");
      }
      setToken(data.access_token);
      setPassword("");
    } catch (err) {
      notify(err instanceof Error
        ? err.message
        : language === "id"
          ? "Server tidak bisa dihubungi. Pastikan backend berjalan."
          : "Cannot reach the server. Make sure the backend is running.", true);
    } finally {
      setLoading(false);
    }
  }

  const fillForm = (item: Item) => {
    setForm(Object.fromEntries(FIELDS.map((f) => [f.key, String(item[f.key] ?? "")])));
    setTargetId(String(item.id));
    setSelected(item);
    setIdStatus("found");
  };

  const clearForm = () => {
    setForm(emptyForm);
    setTargetId("");
    setIdStatus("unknown");
  };

  const buildBody = () => {
    const body: Record<string, string | number> = {};
    for (const f of FIELDS) {
      const v = (form[f.key] ?? "").trim();
      if (!v) throw new Error(language === "id" ? `${fieldLabel(f.key)} belum diisi.` : `${fieldLabel(f.key)} is required.`);
      body[f.key] = f.type === "number" ? Number(v) : v;
    }
    return body;
  };

  // ===== GET by ID =====
  async function handleLoadById() {
    if (!targetId.trim()) return notify(language === "id" ? "Masukkan ID dulu." : "Enter an ID first.", true);
    try {
      const data = await request(`${ITEMS_URL}/${targetId}`);
      fillForm({ id: Number(targetId), ...(data.item ?? data) });
      notify(language === "id" ? "Data dimuat." : "Item loaded.");
    } catch (e) {
      setIdStatus("missing");
      notify(e instanceof Error ? e.message : language === "id" ? "ID tidak ditemukan." : "ID not found.", true);
    }
  }

  // ===== POST =====
  async function handleCreate() {
    try {
      const nextId = items.length ? Math.max(...items.map((it) => it.id)) + 1 : 1;
      const id = targetId.trim() || String(nextId);
      await request(`${ITEMS_URL}/${id}`, { method: "POST", body: JSON.stringify(buildBody()) });
      notify(language === "id" ? `Data ditambahkan dengan ID ${id}.` : `Item added with ID ${id}.`);
      setTargetId(id);
      setIdStatus("found");
      loadItems();
    } catch (e) {
      notify(e instanceof Error ? e.message : language === "id" ? "Gagal menambah data." : "Failed to add item.", true);
    }
  }

  // ===== PUT =====
  async function handleUpdate() {
    if (!targetId.trim()) return notify(language === "id" ? "Isi Target ID atau pilih data dulu." : "Enter a target ID or select an item first.", true);
    try {
      await request(`${ITEMS_URL}/${targetId}`, { method: "PUT", body: JSON.stringify(buildBody()) });
      notify(language === "id" ? "Data diperbarui." : "Item updated.");
      loadItems();
    } catch (e) {
      notify(e instanceof Error ? e.message : language === "id" ? "Gagal memperbarui data." : "Failed to update item.", true);
    }
  }

  // ===== DELETE =====
  async function handleDelete() {
    if (!targetId.trim()) return notify(language === "id" ? "Isi Target ID atau pilih data dulu." : "Enter a target ID or select an item first.", true);
    if (!confirm(language === "id" ? `Hapus data dengan ID ${targetId}?` : `Delete item with ID ${targetId}?`)) return;
    try {
      await request(`${ITEMS_URL}/${targetId}`, { method: "DELETE" });
      notify(language === "id" ? "Data dihapus." : "Item deleted.");
      setSelected(null);
      clearForm();
      loadItems();
    } catch (e) {
      notify(e instanceof Error ? e.message : language === "id" ? "Gagal menghapus data." : "Failed to delete item.", true);
    }
  }

  // ===== PENGATURAN AUTO-LOGOUT =====
  function applyMinutes(mins: number) {
    const clean = Math.max(1, Math.min(100_000, Math.floor(mins)));
    setLogoutMode("minutes");
    setLogoutMinutes(clean);
    setMinutesInput(String(clean));
    setSessionStart(Date.now());
    localStorage.setItem(`logout_mode_${who}`, "minutes");
    localStorage.setItem(`logout_minutes_${who}`, String(clean));
    notify(language === "id" ? `Auto-logout diatur ke ${clean} menit.` : `Auto-logout set to ${clean} minutes.`);
  }

  function handleSaveCustomMinutes(e: React.FormEvent) {
    e.preventDefault();
    const parsed = Number(minutesInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return notify(language === "id" ? "Masukkan jumlah menit lebih dari 0." : "Enter a duration greater than 0 minutes.", true);
    }
    applyMinutes(parsed);
  }

  function handleSetUnlimited() {
    setLogoutMode("unlimited");
    localStorage.setItem(`logout_mode_${who}`, "unlimited");
    notify(language === "id" ? "Auto-logout diatur ke Unlimited." : "Auto-logout set to unlimited.");
  }

  const maxStock = Math.max(1, ...items.map((it) => num(it[STOCK_KEY])));
  const outCount = items.filter((it) => num(it[STOCK_KEY]) === 0).length;
  const lowCount = items.filter((it) => num(it[STOCK_KEY]) > 0 && num(it[STOCK_KEY]) <= LOW_STOCK).length;

  // ===== CARI & URUTKAN =====
  const visibleItems = items
    .filter((it) => String(it[NAME_KEY] ?? "").toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => {
      if (sortBy === "nama") return String(a[NAME_KEY]).localeCompare(String(b[NAME_KEY]));
      if (sortBy === "stok") return num(a[STOCK_KEY]) - num(b[STOCK_KEY]);
      if (sortBy === "harga") return num(a.harga) - num(b.harga);
      return a.id - b.id;
    });

  if (!ready) return null;

  // ===================== LOGIN =====================
  if (!token) {
    return (
      <>
        <style>{css}</style>
        <div className="login">
          <section className="login-art" aria-hidden="true">
            <svg viewBox="0 0 400 520" preserveAspectRatio="xMidYMid slice">
              <rect width="400" height="520" fill="#1b1a33" />
              <circle cx="90" cy="120" r="130" fill="#4f46e5" />
              <circle cx="300" cy="210" r="110" fill="#3ddc97" style={{ mixBlendMode: "screen" }} />
              <circle cx="170" cy="360" r="140" fill="#ffcf3f" style={{ mixBlendMode: "screen" }} />
              <rect x="40" y="410" width="320" height="8" rx="4" fill="#f2f3fa" />
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <rect
                  key={i}
                  x={60 + i * 50}
                  y={410 - (40 + ((i * 37) % 90))}
                  width="30"
                  height={40 + ((i * 37) % 90)}
                  rx="5"
                  fill="#f2f3fa"
                  opacity=".9"
                />
              ))}
            </svg>
            <p>{language === "id" ? "Setiap barang punya tempatnya." : "A place for everything."}</p>
          </section>
          <form className="login-form" onSubmit={handleLogin}>
            <h1>{t.loginTitle}</h1>
            <p className="muted">{t.loginDescription}</p>
            {notice && <div className={`notice ${notice.error ? "err" : "ok"}`}>{notice.text}</div>}
            <label htmlFor="u">{language === "id" ? "Username" : "Username"}</label>
            <input id="u" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
            <label htmlFor="p">Password</label>
            <div className="pw">
              <input
                id="p"
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="eye"
                onClick={() => setShowPw(!showPw)}
                aria-label={showPw
                  ? language === "id" ? "Sembunyikan password" : "Hide password"
                  : language === "id" ? "Tampilkan password" : "Show password"}
              >
                {showPw ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 3l18 18" />
                    <path d="M10.6 6.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7c1.6 0 3-.4 4.3-1" />
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
            <button className="btn indigo" disabled={loading}>{loading ? t.processing : t.login}</button>
          </form>
        </div>
      </>
    );
  }

  // ===================== DASHBOARD =====================
  return (
    <>
      <style>{css}</style>
      <div className="layout">
        <aside className="side">
          <div className="brand">
            <svg width="38" height="38" viewBox="0 0 32 32" aria-hidden="true">
              <rect x="2" y="2" width="28" height="28" rx="9" fill="#4f46e5" />
              <rect x="8" y="15" width="4.5" height="9" rx="1.6" fill="#fff" />
              <rect x="13.8" y="8" width="4.5" height="16" rx="1.6" fill="#3ddc97" />
              <rect x="19.6" y="12" width="4.5" height="12" rx="1.6" fill="#ffcf3f" />
            </svg>
            <div><b>Gudangku</b><span>FastAPI System</span></div>
          </div>
          <nav>
            <button className={view === "dashboard" ? "nav on" : "nav"} onClick={() => setView("dashboard")}>
              {t.dashboard} <span className="count">{items.length}</span>
            </button>
            <button className={view === "form" ? "nav on" : "nav"} onClick={() => setView("form")}>
              {t.dataForm}
            </button>
            <button className={view === "settings" ? "nav on" : "nav"} onClick={() => setView("settings")}>
              {t.settings}
            </button>
          </nav>
          <div className="alert">
            <b>{t.stockStatus}</b>
            <span>
              {outCount === 0 && lowCount === 0
                ? t.allStockSafe
                : [
                    outCount > 0 ? `${outCount} ${t.outOfStock}` : "",
                    lowCount > 0 ? `${lowCount} ${t.lowStock}` : "",
                  ]
                    .filter(Boolean)
                    .join(" & ") + "."}
            </span>
          </div>
          <button className="out" onClick={logout}>{t.logout}</button>
        </aside>

        <main className="main">
          {notice && <div className={`toast ${notice.error ? "err" : "ok"}`} role="status">{notice.text}</div>}

          <header className="head">
            <div>
              {view === "dashboard" && (
                <>
                  <h1>{t.dashboardTitle}</h1>
                  <p className="muted">{t.dashboardDescription}</p>
                </>
              )}
              {view === "form" && (
                <>
                  <h1>{t.formTitle}</h1>
                  <p className="muted">{t.formDescription}</p>
                </>
              )}
              {view === "settings" && (
                <>
                  <h1>{t.settings}</h1>
                  <p className="muted">{t.settingsDescription}</p>
                </>
              )}
            </div>

            <div className="chip">
              <span className="avatar">{who.charAt(0).toUpperCase()}</span>
              <b>{who}</b>
            </div>
          </header>

          {view === "dashboard" && (
            <>
              <section className="stats">
                <div className="card green">
                  <i className="s1" /><i className="s2" />
                  <span>{t.totalRecords}</span><b>{items.length} {t.data}</b>
                </div>
                <div className="card blue">
                  <i className="s1" /><i className="s2" />
                  <span>{t.selectedId}</span><b>{selected ? `#${selected.id}` : "-"}</b>
                </div>
                <div className="card yellow">
                  <i className="s1" /><i className="s2" />
                  <span>{t.apiConnection}</span>
                  <b className="conn"><em className={online ? "dot on" : "dot"} />{online === null ? t.checking : online ? t.connected : t.disconnected}</b>
                </div>
              </section>

              <section className="panel">
                <div className="panel-h">
                  <b>{t.dataList}</b>
                  <button className="btn ghost" onClick={loadItems}>{t.refreshTable}</button>
                </div>
                <div className="idrow" style={{ padding: "0 22px 14px" }}>
                  <input placeholder={t.searchItem} value={search} onChange={(e) => setSearch(e.target.value)} aria-label={t.searchItem} />
                  <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label={t.sort} style={{ padding: "0 12px", border: "1px solid #dfe1f0", borderRadius: 12, fontFamily: "inherit" }}>
                    <option value="id">{t.sortById}</option>
                    <option value="nama">{t.sortName}</option>
                    <option value="stok">{t.sortStock}</option>
                    <option value="harga">{t.sortPrice}</option>
                  </select>
                </div>
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>ID</th>
                        {FIELDS.map((f) => <th key={f.key}>{fieldLabel(f.key)}</th>)}
                        <th>{t.actions}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleItems.length === 0 ? (
                        <tr><td colSpan={FIELDS.length + 2} className="empty">{items.length === 0 ? t.noData : t.itemNotFound}</td></tr>
                      ) : (
                        visibleItems.map((it) => (
                          <tr key={it.id} className={selected?.id === it.id ? "sel" : ""} onClick={() => setSelected(it)}>
                            <td className="id">#{it.id}</td>
                            {FIELDS.map((f) => {
                              if (f.key === NAME_KEY) {
                                const n = String(it[f.key] ?? "");
                                return (
                                  <td key={f.key}>
                                    <div className="who">
                                      <span className="ic" style={{ background: `hsl(${hue(n)} 70% 88%)`, color: `hsl(${hue(n)} 60% 28%)` }}>
                                        {n.charAt(0).toUpperCase()}
                                      </span>
                                      <b>{n}</b>
                                    </div>
                                  </td>
                                );
                              }
                              if (f.key === STOCK_KEY) {
                                const v = num(it[f.key]);
                                const empty = v === 0;
                                const low = v > 0 && v <= LOW_STOCK;
                                return (
                                  <td key={f.key}>
                                    <div className="stock">
                                      <div className="track"><div style={{ width: empty ? "0%" : `${Math.max(6, (v / maxStock) * 100)}%`, background: low ? "#f43f5e" : "#4f46e5" }} /></div>
                                      <b className={empty || low ? "lowtxt" : ""}>{v}</b>
                                      {empty && <span className="low">{t.out}</span>}
                                      {low && <span className="low">{t.low}</span>}
                                    </div>
                                  </td>
                                );
                              }
                              if (f.key === "harga") return <td key={f.key}>Rp {num(it[f.key]).toLocaleString("id-ID")}</td>;
                              return <td key={f.key}>{String(it[f.key] ?? "")}</td>;
                            })}
                            <td>
                              <button className="btn dark sm" onClick={(e) => { e.stopPropagation(); fillForm(it); setView("form"); }}>
                                {t.editInForm}
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="code">
                <b>{t.jsonPreview} {selected ? selected.id : "-"})</b>
                {selected ? <JsonView obj={selected} /> : <pre>{t.clickRow}</pre>}
              </section>
            </>
          )}

          {view === "form" && (
            <>
              <section className="panel pad">
                <div className="row">
                  <b>{t.targetId}</b>
                  {idStatus === "found" && <span className="tag ok">{t.registered}</span>}
                  {idStatus === "missing" && <span className="tag err">{t.notRegistered}</span>}
                </div>
                <div className="idrow">
                  <input placeholder={t.enterId} value={targetId} onChange={(e) => { setTargetId(e.target.value); setIdStatus("unknown"); }} aria-label={t.targetId} />
                  <button className="btn dark" onClick={handleLoadById}>{t.loadData}</button>
                </div>
              </section>

              <section className="panel pad">
                <div className="row">
                  <b>{t.itemEditor}</b>
                  <button className="link" onClick={clearForm}>{t.clearForm}</button>
                </div>
                <div className="grid">
                  {FIELDS.map((f) => (
                    <div key={f.key} className={f.key === "description" ? "field wide" : "field"}>
                      <label htmlFor={f.key}>{fieldLabel(f.key)}</label>
                      <input id={f.key} type={f.type} placeholder={fieldPlaceholder(f.key)} value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
                    </div>
                  ))}
                </div>
                <div className="actions">
                  <button className="btn mint" onClick={handleCreate}>{t.addNew}</button>
                  <button className="btn amber" onClick={handleUpdate}>{t.update}</button>
                  <button className="btn coral" onClick={handleDelete}>{t.delete}</button>
                </div>
              </section>
            </>
          )}

          {view === "settings" && (
            <section className="panel pad">
              <div className="timeout-box">
                <b>{t.preferences}</b>
                <div className="settings-grid">
                  <div className="field">
                    <label htmlFor="theme-setting">{t.theme}</label>
                    <select
                      id="theme-setting"
                      className="settings-select"
                      value={theme}
                      onChange={(e) => setTheme(e.target.value as Theme)}
                    >
                      <option value="light">{t.light}</option>
                      <option value="dark">{t.dark}</option>
                      <option value="system">{t.system}</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="language-setting">{t.language}</label>
                    <select
                      id="language-setting"
                      className="settings-select"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as Language)}
                    >
                      <option value="id">Indonesia (ID)</option>
                      <option value="en">English (EN)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="timeout-box">
                <div className="row">
                  <b>{t.autoLogoutSettings}</b>
                  <span className={logoutMode === "unlimited" ? "tag ok" : "tag"}>
                    {t.active} {logoutMode === "unlimited" ? "Unlimited" : `${logoutMinutes} ${t.minutes}`}
                  </span>
                </div>

                <div className="preset-row">
                  {PRESET_MINUTES.map((m) => {
                    const active = logoutMode === "minutes" && logoutMinutes === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        className={active ? "preset-btn active" : "preset-btn"}
                        onClick={() => applyMinutes(m)}
                      >
                        {m} {t.minutes}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    className={logoutMode === "unlimited" ? "preset-btn active" : "preset-btn"}
                    onClick={handleSetUnlimited}
                  >
                    Unlimited
                  </button>
                </div>

                <form className="idrow" onSubmit={handleSaveCustomMinutes}>
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    placeholder={t.customMinutes}
                    value={minutesInput}
                    onChange={(e) => setMinutesInput(e.target.value)}
                    aria-label={t.customMinutesLabel}
                  />
                  <button type="submit" className="btn dark">
                    {t.applyMinutes}
                  </button>
                </form>
              </div>

              <div className="actions">
                <button type="button" className="btn dark" onClick={() => setView("dashboard")}>
                  {t.backToDashboard}
                </button>
              </div>
            </section>
          )}
        </main>
      </div>
    </>
  );
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=Sora:wght@500;700&family=Figtree:wght@400;500;600&display=swap');
:root{--ink:#1b1a33;--paper:#f2f3fa;--line:#e6e8f4;--indigo:#4f46e5;--muted:#6b6f8d;--surface:#fff;--surface-soft:#f7f8fd;--input-bg:#fbfbfe;--border:#dfe1f0;--hover:#fafaff;--selected:#f1f0ff;color-scheme:light}
:root[data-theme="dark"]{--ink:#e8e9f7;--paper:#11121b;--line:#303244;--indigo:#7169f5;--muted:#a3a6bf;--surface:#1b1d2a;--surface-soft:#222433;--input-bg:#171925;--border:#3a3d52;--hover:#242637;--selected:#292944;color-scheme:dark}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]){--ink:#e8e9f7;--paper:#11121b;--line:#303244;--indigo:#7169f5;--muted:#a3a6bf;--surface:#1b1d2a;--surface-soft:#222433;--input-bg:#171925;--border:#3a3d52;--hover:#242637;--selected:#292944;color-scheme:dark}}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font-family:Figtree,system-ui,sans-serif;font-size:15px;line-height:1.5}
h1{font-family:Sora,sans-serif;font-size:30px;margin:0;letter-spacing:-.03em}
.muted{color:var(--muted);margin:6px 0 0;font-size:15px}
button{font-family:inherit}
:focus-visible{outline:3px solid #a5b4fc;outline-offset:2px}

.layout{display:flex;min-height:100vh;padding:16px;gap:20px}
.side{width:240px;flex:none;background:#1b1a33;color:#e8e9f7;padding:24px 16px;display:flex;flex-direction:column;gap:26px;border-radius:26px;position:sticky;top:16px;height:calc(100vh - 32px)}
.brand{display:flex;align-items:center;gap:12px;padding:0 6px}
.brand b{font-family:Sora,sans-serif;font-size:18px;display:block;line-height:1.1}
.brand span{font-size:12px;color:#9a9cc4}
nav{display:grid;gap:6px}
.nav{display:flex;justify-content:space-between;align-items:center;border:0;background:none;color:#b9bbdc;padding:11px 14px;border-radius:14px;cursor:pointer;font-size:14px;font-weight:500;min-height:46px;text-align:left}
.nav:hover{background:#2a2850;color:#fff}
.nav.on{background:var(--indigo);color:#fff;font-weight:600}
.count{background:rgba(255,255,255,.2);border-radius:99px;padding:1px 10px;font-size:12px}
.alert{margin-top:auto;padding:16px;border-radius:18px;background:#26244d;display:grid;gap:6px}
.alert b{font-family:Sora,sans-serif;font-size:14px}
.alert span{font-size:13px;color:#b9bbdc;line-height:1.45}
.out{border:1px solid #3b3970;background:none;color:#d4d5f0;border-radius:12px;padding:10px;font-size:13px;min-height:44px;cursor:pointer}
.out:hover{background:#3b3970}

.main{flex:1;min-width:0;padding:14px 18px 40px 6px;max-width:1160px}
.head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding-bottom:20px;margin-bottom:24px;border-bottom:1px solid var(--line)}
.chip{display:flex;align-items:center;gap:10px;background:var(--surface);border:1px solid var(--line);border-radius:99px;padding:6px 16px 6px 6px;font-size:14px}
.avatar{width:36px;height:36px;border-radius:50%;background:var(--indigo);color:#fff;display:grid;place-items:center;font-weight:700;font-family:Sora,sans-serif}

.timeout-box{background:var(--surface-soft);border:1px solid var(--line);border-radius:16px;padding:18px;margin-bottom:22px;display:grid;gap:12px}
.settings-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}
.settings-select{width:100%;min-height:44px;padding:10px 12px;border:1px solid var(--border);background:var(--input-bg);color:var(--ink);border-radius:12px;font:inherit}
.preset-row{display:flex;flex-wrap:wrap;gap:8px}
.preset-btn{border:1px solid var(--border);background:var(--surface);color:var(--ink);border-radius:99px;padding:8px 14px;font-size:13px;font-weight:600;cursor:pointer;transition:background .12s,color .12s,border-color .12s}
.preset-btn:hover{background:#eef0fc;border-color:#b9c0f2}
.preset-btn.active{background:var(--indigo);color:#fff;border-color:var(--indigo)}

.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px;margin-bottom:26px}
.card{position:relative;overflow:hidden;color:#14132b;border-radius:22px;padding:22px 24px;min-height:128px;display:flex;flex-direction:column;justify-content:space-between}
.card span{position:relative;font-size:13px;font-weight:600;letter-spacing:.02em}
.card b{position:relative;font-family:Sora,sans-serif;font-size:34px;letter-spacing:-.03em}
.card i{position:absolute;display:block}
.conn{display:flex;align-items:center;gap:10px;font-size:26px!important}
.dot{width:12px;height:12px;border-radius:50%;background:#14132b;display:inline-block;opacity:.45}
.dot.on{opacity:1}
.green{background:#3ddc97}
.green .s1{right:-30px;top:-34px;width:130px;height:130px;border-radius:50%;background:#1fb877;opacity:.55}
.green .s2{right:46px;bottom:-40px;width:80px;height:80px;border-radius:50%;background:#a6f3cf;opacity:.8}
.blue{background:#7fb2ff}
.blue .s1{right:-24px;top:-24px;width:110px;height:110px;border-radius:26px;background:#4f8cf0;opacity:.55;transform:rotate(18deg)}
.blue .s2{right:50px;bottom:-30px;width:70px;height:70px;border-radius:20px;background:#b9d4ff;opacity:.85;transform:rotate(-12deg)}
.yellow{background:#ffcf3f}
.yellow .s1{right:-34px;top:-30px;width:120px;height:120px;border-radius:50%;border:16px solid #f2b300;opacity:.55}
.yellow .s2{right:40px;bottom:-34px;width:78px;height:78px;border-radius:50%;border:12px solid #ffe28a}

.panel{background:var(--surface);border:1px solid var(--line);border-radius:22px;overflow:hidden;margin-bottom:26px}
.panel.pad{padding:24px}
.panel-h{display:flex;justify-content:space-between;align-items:center;padding:18px 22px}
.panel-h b{font-family:Sora,sans-serif;font-size:16px}
.scroll{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:14px}
th{text-align:left;font-size:13px;color:var(--muted);font-weight:600;padding:13px 22px;background:var(--surface-soft);border-bottom:1px solid var(--line)}
td{padding:14px 22px;border-bottom:1px solid var(--line);vertical-align:middle}
tbody tr{cursor:pointer}
tbody tr:hover{background:var(--hover)}
tr.sel{background:var(--selected)}
tr.sel td:first-child{box-shadow:inset 4px 0 0 var(--indigo)}
.id{color:var(--muted);font-variant-numeric:tabular-nums}
.who{display:flex;align-items:center;gap:12px}
.who b{font-weight:600}
.ic{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;font-family:Sora,sans-serif;font-weight:700;font-size:14px;flex:none}
.stock{display:flex;align-items:center;gap:10px}
.track{width:90px;height:8px;border-radius:99px;background:var(--line);flex:none}
.track div{height:8px;border-radius:99px}
.lowtxt{color:#c01540}
.low{font-size:12px;font-weight:600;background:#ffe4e9;color:#c01540;border-radius:99px;padding:2px 9px}
.empty{text-align:center;color:var(--muted);padding:34px 22px}

.code{background:#1b1a33;border-radius:22px;padding:22px 24px;color:#e8e9f7}
.code b{font-family:Sora,sans-serif;font-size:15px}
.code pre{margin:14px 0 0;background:#12112a;border-radius:14px;padding:18px 20px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:14px;line-height:1.7;overflow:auto;color:#cfd0ee}
.jk{color:#8ab4ff}.jn{color:#ffcf3f}.js{color:#3ddc97}

input{width:100%;padding:12px 14px;border:1px solid var(--border);background:var(--input-bg);border-radius:12px;font-size:14px;font-family:inherit;color:inherit}
input:focus{border-color:var(--indigo);background:var(--surface)}
select{color:var(--ink);background:var(--input-bg)}
label{display:block;font-weight:600;font-size:14px;margin:0 0 6px}
.btn{border:0;border-radius:12px;padding:12px 18px;color:#fff;font-weight:600;font-size:14px;min-height:44px;cursor:pointer;transition:transform .12s,filter .12s}
.btn:hover{filter:brightness(1.1)}
.btn:active{transform:scale(.98)}
.btn.sm{padding:8px 16px;font-size:13px}
.indigo{background:var(--indigo)}.dark{background:#1b1a33}.mint{background:#0b8f66}.amber{background:#c98200}.coral{background:#e11d48}
.btn.ghost{background:var(--surface);color:var(--ink);border:1px solid var(--border);font-size:13px}
.row{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:10px;flex-wrap:wrap}
.idrow{display:flex;gap:10px}
.idrow input{flex:1}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px;margin-bottom:22px}
.field.wide{grid-column:1/-1}
.actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}
.link{background:none;border:0;color:var(--indigo);font-weight:600;font-size:13px;cursor:pointer;text-decoration:underline}
.tag{font-size:12px;font-weight:600;padding:3px 10px;border-radius:99px;background:var(--line);color:var(--ink)}
.tag.ok{background:#e7f8f1;color:#0a7d58}.tag.err{background:#ffe4e9;color:#c01540}

.toast{position:fixed;right:24px;top:20px;z-index:20;padding:12px 18px;border-radius:12px;font-weight:600;font-size:14px;box-shadow:0 10px 30px rgba(27,26,51,.18);animation:pop .25s ease both}
.toast.ok,.notice.ok{background:#e7f8f1;color:#0a7d58}
.toast.err,.notice.err{background:#ffe4e9;color:#c01540}
.notice{padding:10px 14px;border-radius:10px;font-size:14px;margin:14px 0 4px}
@keyframes pop{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}

.login{min-height:100vh;display:grid;grid-template-columns:1.1fr 1fr}
.login-art{position:relative;overflow:hidden}
.login-art svg{position:absolute;inset:0;width:100%;height:100%}
.login-art p{position:absolute;left:36px;bottom:36px;margin:0;color:#fff;font-family:Sora,sans-serif;font-size:22px;max-width:260px;text-shadow:0 2px 12px rgba(0,0,0,.4)}
.login-form{align-self:center;justify-self:center;width:min(380px,86%);display:grid;gap:8px}
.login-form h1{font-size:26px}
.login-form .btn{margin-top:12px}
.pw{position:relative}
.pw input{padding-right:48px}
.eye{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:44px;height:44px;border:0;background:none;color:#6b6f8d;cursor:pointer;display:grid;place-items:center;border-radius:10px}
.eye:hover{color:#1b1a33}

@media(max-width:860px){
  .layout{flex-direction:column;padding:12px}
  .side{width:100%;height:auto;position:static;flex-direction:row;flex-wrap:wrap;align-items:center;gap:12px;padding:16px;border-radius:20px}
  nav{display:flex;order:3;width:100%}
  .alert{display:none}
  .out{margin-left:auto}
  .main{padding:10px 4px 40px}
  h1{font-size:24px}
  .login{grid-template-columns:1fr}
  .login-art{min-height:170px}
}
@media(prefers-reduced-motion:reduce){.toast{animation:none}}
`;