"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const API =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL) || "http://127.0.0.1:8000";

// ====== SESUAIKAN DENGAN /docs (POST /items > Request body) ======
// key   = nama field di backend (harus sama persis)
// label = tulisan yang tampil di layar (bebas)
const FIELDS = [
  { key: "name", label: "Nama Barang", type: "text", placeholder: "Contoh: Indomie Goreng" },
  { key: "Umur", label: "Stok", type: "number", placeholder: "Jumlah stok" },
  { key: "NUPTK", label: "Harga", type: "number", placeholder: "Harga barang" },
  { key: "description", label: "Keterangan", type: "text", placeholder: "Keterangan barang" },
];
const ITEMS_URL = "/items";

const MAX_TIMEOUT_MS = 2_147_483_647;
const PRESET_MINUTES = [1, 5, 15, 30, 60];

type Item = { id: number; [key: string]: string | number | null };
type Form = Record<string, string>;
type Notice = { text: string; error: boolean } | null;
type LogoutMode = "minutes" | "unlimited";

const emptyForm: Form = Object.fromEntries(FIELDS.map((f) => [f.key, ""]));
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
      setNotice({ text: `Sesi habis (${logoutMinutes} menit). Silakan login lagi.`, error: true });
      setTimeout(() => setNotice(null), 6000);
    };

    if (sisa <= 0) {
      keluar();
      return;
    }

    const t = setTimeout(keluar, Math.min(sisa, MAX_TIMEOUT_MS));
    return () => clearTimeout(t);
  }, [token, sessionStart, logoutMode, logoutMinutes, logout]);

  // Semua request ke backend lewat sini (otomatis bawa token JWT)
  const request = useCallback(
    async (path: string, options: RequestInit = {}) => {
      const res = await fetch(API + path, {
        ...options,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        logout();
        throw new Error("Sesi habis. Silakan masuk lagi.");
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const d = data?.detail;
        throw new Error(
          typeof d === "string"
            ? d
            : res.status === 403
            ? "Akses ditolak: role akun ini tidak cukup."
            : `Error ${res.status}`
        );
      }
      return data;
    },
    [token, logout]
  );

  // ===== GET semua =====
  const loadItems = useCallback(async () => {
    try {
      const data = await request(ITEMS_URL);
      setItems(Array.isArray(data) ? data : data?.items ?? data?.data ?? []);
      setOnline(true);
    } catch (e) {
      setOnline(false);
      notify(e instanceof Error ? e.message : "Gagal memuat data", true);
    }
  }, [request, notify]);

  useEffect(() => {
    if (token) loadItems();
  }, [token, loadItems]);

  // ===== LOGIN =====
  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      // coba JSON dulu, kalau 422 coba format form (OAuth2)
      let res = await fetch(API + "/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Username atau password salah.");
      setToken(data.access_token);
      setPassword("");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Server tidak bisa dihubungi. Pastikan backend berjalan.", true);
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
      if (!v) throw new Error(`${f.label} belum diisi.`);
      body[f.key] = f.type === "number" ? Number(v) : v;
    }
    return body;
  };

  // ===== GET by ID =====
  async function handleLoadById() {
    if (!targetId.trim()) return notify("Masukkan ID dulu.", true);
    try {
      const data = await request(`${ITEMS_URL}/${targetId}`);
      fillForm({ id: Number(targetId), ...(data.item ?? data) });
      notify("Data dimuat.");
    } catch (e) {
      setIdStatus("missing");
      notify(e instanceof Error ? e.message : "ID tidak ditemukan.", true);
    }
  }

  // ===== POST =====
  async function handleCreate() {
    try {
      const nextId = items.length ? Math.max(...items.map((it) => it.id)) + 1 : 1;
      const id = targetId.trim() || String(nextId);
      await request(`${ITEMS_URL}/${id}`, { method: "POST", body: JSON.stringify(buildBody()) });
      notify(`Data ditambahkan dengan ID ${id}.`);
      setTargetId(id);
      setIdStatus("found");
      loadItems();
    } catch (e) {
      notify(e instanceof Error ? e.message : "Gagal menambah data.", true);
    }
  }

  // ===== PUT =====
  async function handleUpdate() {
    if (!targetId.trim()) return notify("Isi Target ID atau pilih data dulu.", true);
    try {
      await request(`${ITEMS_URL}/${targetId}`, { method: "PUT", body: JSON.stringify(buildBody()) });
      notify("Data diperbarui.");
      loadItems();
    } catch (e) {
      notify(e instanceof Error ? e.message : "Gagal memperbarui data.", true);
    }
  }

  // ===== DELETE =====
  async function handleDelete() {
    if (!targetId.trim()) return notify("Isi Target ID atau pilih data dulu.", true);
    if (!confirm(`Hapus data dengan ID ${targetId}?`)) return;
    try {
      await request(`${ITEMS_URL}/${targetId}`, { method: "DELETE" });
      notify("Data dihapus.");
      setSelected(null);
      clearForm();
      loadItems();
    } catch (e) {
      notify(e instanceof Error ? e.message : "Gagal menghapus data.", true);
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
    notify(`Auto-logout diatur ke ${clean} menit.`);
  }

  function handleSaveCustomMinutes(e: React.FormEvent) {
    e.preventDefault();
    const parsed = Number(minutesInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return notify("Masukkan jumlah menit lebih dari 0.", true);
    }
    applyMinutes(parsed);
  }

  function handleSetUnlimited() {
    setLogoutMode("unlimited");
    localStorage.setItem(`logout_mode_${who}`, "unlimited");
    notify("Auto-logout diatur ke Unlimited.");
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
        <div className="login-wrap">
          <form className="login-card" onSubmit={handleLogin}>
            <h1>FastAPI System</h1>
            <p>Silakan login untuk melanjutkan</p>
            {notice && <div className={`notice ${notice.error ? "err" : "ok"}`}>{notice.text}</div>}
            <label htmlFor="u">Username</label>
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
                aria-label={showPw ? "Sembunyikan password" : "Tampilkan password"}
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
            <button className="btn indigo" disabled={loading}>{loading ? "Memproses..." : "Masuk"}</button>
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
        <aside className="sidebar">
          <h2>FastAPI System</h2>
          <button className={view === "dashboard" ? "nav active" : "nav"} onClick={() => setView("dashboard")}>
            Dashboard <span className="badge">{items.length}</span>
          </button>
          <button className={view === "form" ? "nav active" : "nav"} onClick={() => setView("form")}>
            Form Isian Data
          </button>
          <button className="nav logout" onClick={logout}>Logout</button>
        </aside>

        <main className="main">
          {notice && <div className={`toast ${notice.error ? "err" : "ok"}`} role="status">{notice.text}</div>}

          <header className="head">
            <div>
              {view === "dashboard" && (
                <>
                  <h1>Dashboard Data Item</h1>
                  <p className="muted">Ringkasan dan daftar lengkap data yang tersimpan di server</p>
                </>
              )}
              {view === "form" && (
                <>
                  <h1>Form Entri &amp; Edit Data</h1>
                  <p className="muted">Kelola data secara real-time</p>
                </>
              )}
              {view === "settings" && (
                <>
                  <h1>Settings</h1>
                  <p className="muted">Atur durasi auto-logout sesi aktif</p>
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
                  <span>Total Record</span><b>{items.length} Data</b>
                </div>
                <div className="card blue">
                  <i className="s1" /><i className="s2" />
                  <span>Selected ID</span><b>{selected ? `#${selected.id}` : "-"}</b>
                </div>
                <div className="card yellow">
                  <i className="s1" /><i className="s2" />
                  <span>Koneksi API</span>
                  <b className="conn"><em className={online ? "dot on" : "dot"} />{online === null ? "Mengecek..." : online ? "Terhubung" : "Terputus"}</b>
                </div>
              </section>

              <section className="panel">
                <div className="panel-h">
                  <b>Daftar Data</b>
                  <button className="btn ghost" onClick={loadItems}>Refresh Table</button>
                </div>
                <div className="idrow" style={{ padding: "0 22px 14px" }}>
                  <input placeholder="Cari nama barang..." value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Cari nama barang" />
                  <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Urutkan" style={{ padding: "0 12px", border: "1px solid #dfe1f0", borderRadius: 12, fontFamily: "inherit" }}>
                    <option value="id">Urutkan: ID</option>
                    <option value="nama">Nama (A-Z)</option>
                    <option value="stok">Stok (sedikit ke banyak)</option>
                    <option value="harga">Harga (murah ke mahal)</option>
                  </select>
                </div>
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>ID</th>
                        {FIELDS.map((f) => <th key={f.key}>{f.label}</th>)}
                        <th>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleItems.length === 0 ? (
                        <tr><td colSpan={FIELDS.length + 2} className="empty">{items.length === 0 ? "Belum ada data. Tambahkan lewat Form Isian Data." : "Barang tidak ditemukan."}</td></tr>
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
                                      {empty && <span className="low">Habis</span>}
                                      {low && <span className="low">Menipis</span>}
                                    </div>
                                  </td>
                                );
                              }
                              if (f.key === "harga") return <td key={f.key}>Rp {num(it[f.key]).toLocaleString("id-ID")}</td>;
                              return <td key={f.key}>{String(it[f.key] ?? "")}</td>;
                            })}
                            <td>
                              <button className="btn dark sm" onClick={(e) => { e.stopPropagation(); fillForm(it); setView("form"); }}>
                                Edit di Form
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
                <b>Preview JSON Selected Item (ID {selected ? selected.id : "-"})</b>
                {selected ? <JsonView obj={selected} /> : <pre>Klik salah satu baris untuk melihat datanya.</pre>}
              </section>
            </>
          )}

          {view === "form" && (
            <>
              <section className="panel pad">
                <div className="row">
                  <b>Target ID</b>
                  {idStatus === "found" && <span className="tag ok">ID Sudah Terdaftar</span>}
                  {idStatus === "missing" && <span className="tag err">ID Belum Terdaftar</span>}
                </div>
                <div className="idrow">
                  <input placeholder="Masukkan ID..." value={targetId} onChange={(e) => { setTargetId(e.target.value); setIdStatus("unknown"); }} aria-label="Target ID" />
                  <button className="btn dark" onClick={handleLoadById}>Muat Data (GET)</button>
                </div>
              </section>

              <section className="panel pad">
                <div className="row">
                  <b>Input / Edit Data Item</b>
                  <button className="link" onClick={clearForm}>Kosongkan Form</button>
                </div>
                <div className="grid">
                  {FIELDS.map((f) => (
                    <div key={f.key} className={f.key === "description" ? "field wide" : "field"}>
                      <label htmlFor={f.key}>{f.label}</label>
                      <input id={f.key} type={f.type} placeholder={f.placeholder} value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
                    </div>
                  ))}
                </div>
                <div className="actions">
                  <button className="btn mint" onClick={handleCreate}>Tambah Baru (POST)</button>
                  <button className="btn amber" onClick={handleUpdate}>Perbarui (PUT)</button>
                  <button className="btn coral" onClick={handleDelete}>Hapus Data</button>
                </div>
              </section>
            </>
          )}

          {view === "settings" && (
            <section className="panel pad">
              <div className="timeout-box">
                <div className="row">
                  <b>Pengaturan Auto-Logout</b>
                  <span className={logoutMode === "unlimited" ? "tag ok" : "tag"}>
                    Aktif: {logoutMode === "unlimited" ? "Unlimited" : `${logoutMinutes} Menit`}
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
                        {m} Menit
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
                    placeholder="Jumlah menit kustom (contoh: 10)"
                    value={minutesInput}
                    onChange={(e) => setMinutesInput(e.target.value)}
                    aria-label="Menit kustom auto-logout"
                  />
                  <button type="submit" className="btn dark">
                    Terapkan Menit
                  </button>
                </form>
              </div>

              <div className="actions">
                <button type="button" className="btn dark" onClick={() => setView("dashboard")}>
                  Kembali ke Dashboard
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
:root{--ink:#1b1a33;--paper:#f2f3fa;--line:#e6e8f4;--indigo:#4f46e5;--muted:#6b6f8d}
*{box-sizing:border-box}
body{margin:0;font-family:Georgia,'Times New Roman',serif;background:#f7f7f3;color:#222}
.layout{display:flex;min-height:100vh}
.sidebar{width:230px;background:#fff;border-right:1px solid #e3e3dc;padding:20px 14px;display:flex;flex-direction:column;gap:6px}
.sidebar h2{margin:0 0 14px;font-size:18px;padding-bottom:14px;border-bottom:1px solid #e3e3dc}
.nav{display:flex;justify-content:space-between;align-items:center;border:0;background:none;padding:11px 12px;border-radius:6px;cursor:pointer;font-family:inherit;font-size:14px;text-align:left}
.nav:hover{background:#f0f0ea}
.nav.active{background:#deded8;font-weight:700}
.nav.logout{margin-top:auto;color:#b91c1c}
.badge{background:#f0f0ea;border:1px solid #ddd;border-radius:4px;padding:1px 8px;font-size:12px}
.main{flex:1;padding:28px 32px;max-width:1200px}
header{border-bottom:1px solid #e3e3dc;margin-bottom:22px;padding-bottom:14px}
header h1{margin:0;font-size:26px}
header p{margin:4px 0 0;color:#666;font-size:14px}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px;margin-bottom:22px}
.stat{border-radius:4px;padding:18px 20px;box-shadow:0 1px 3px rgba(0,0,0,.12);display:grid;gap:10px}
.stat span{font-size:14px;font-weight:700}
.stat b{font-size:22px}
.green{background:#10e070}.blue{background:#519dff}.yellow{background:#fbc400}
.panel{background:#fff;border:1px solid #e3e3dc;border-radius:4px;box-shadow:0 1px 3px rgba(0,0,0,.06);margin-bottom:22px}
.panel.pad{padding:20px}
.panel-head{display:flex;justify-content:space-between;align-items:center;padding:14px 18px;background:#f8f8f6;border-bottom:1px solid #e3e3dc}
.scroll{overflow-x:auto}
table{width:100%;border-collapse:collapse}
th{background:#f3f3ef;text-align:left;font-size:11px;padding:11px 18px}
td{padding:12px 18px;font-size:14px;border-top:1px solid #eee}
tbody tr{cursor:pointer}
tbody tr:hover{background:#fafaf5}
tr.sel{background:#fffbe8;font-weight:700}
.empty{text-align:center;color:#888;font-style:italic;padding:28px}
pre{background:#f3f3f3;border:1px solid #e6e6e6;border-radius:4px;padding:14px;font-size:12px;overflow:auto;margin:10px 0 0}
.small-title{font-size:12px}
.link{background:none;border:0;text-decoration:underline;font-weight:700;font-size:12px;cursor:pointer;font-family:inherit}
.btn{border:0;border-radius:5px;padding:12px 18px;color:#fff;font-weight:700;font-family:inherit;font-size:13px;cursor:pointer}
.btn:hover{opacity:.9}
.btn.small{padding:6px 12px;font-size:12px}
.dark{background:#2b2625}.red{background:#ff3038}.amber{background:#f0ad00}.green-d{background:#006446}
input{width:100%;padding:11px 12px;border:1px solid #e0e0da;background:#f8f8f8;border-radius:5px;font-size:14px;font-family:inherit}
label{display:block;font-weight:700;font-size:14px;margin:0 0 6px}
.row-between{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}
.id-row{display:flex;gap:10px}
.id-row input{flex:1}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;margin-bottom:20px}
.actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}
.tag{font-size:11px;font-weight:700;padding:4px 10px;border-radius:4px}
.tag.ok{background:#d1fae5;color:#065f46}.tag.err{background:#fee2e2;color:#991b1b}
.notice{padding:10px 14px;border-radius:5px;margin-bottom:16px;font-size:14px}
.notice.ok{background:#d1fae5;color:#065f46}.notice.err{background:#fee2e2;color:#991b1b}
.login-wrap{min-height:100vh;display:grid;place-items:center}
.login-card{background:#fff;padding:32px;border-radius:8px;width:360px;display:grid;gap:8px;box-shadow:0 2px 12px rgba(0,0,0,.1)}
.login-card h1{margin:0}.login-card p{margin:0 0 10px;color:#666;font-size:14px}
.login-card .btn{margin-top:10px}
`;