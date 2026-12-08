"use client";

import { useCallback, useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

// ====== SESUAIKAN DENGAN /docs (POST /items > Request body) ======
// "key" harus sama persis dengan field di backend. "label" bebas diubah
// (misalnya jadi "Nama Barang", "Stok", dst).

const FIELDS = [
  {
    key: "nama_barang",
    label: "Nama Barang",
    type: "text",
    placeholder: "Contoh: Roti Sobek Coklat"
  },
  {
    key: "stok",
    label: "Stok",
    type: "number",
    placeholder: "Jumlah stok"
  },
  {
    key: "harga",
    label: "Harga",
    type: "number",
    placeholder: "Harga barang"
  },
  {
    key: "keterangan",
    label: "Keterangan",
    type: "text",
    placeholder: "Keterangan barang"
  },
];
const ITEMS_URL = "/items";
// =================================================================

type Item = { id: number; [key: string]: string | number | null };
type Form = Record<string, string>;

const emptyForm: Form = Object.fromEntries(FIELDS.map((f) => [f.key, ""]));

export default function Home() {
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<"dashboard" | "form">("dashboard");
  const [items, setItems] = useState<Item[]>([]);
  const [online, setOnline] = useState<boolean | null>(null);
  const [selected, setSelected] = useState<Item | null>(null);
  const [targetId, setTargetId] = useState("");
  const [idStatus, setIdStatus] = useState<"unknown" | "found" | "missing">("unknown");
  const [form, setForm] = useState<Form>(emptyForm);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const notify = (text: string, error = false) => {
    setNotice({ text, error });
    setTimeout(() => setNotice(null), 3500);
  };

  useEffect(() => {
    setToken(localStorage.getItem("token"));
    setReady(true);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    setToken(null);
    setItems([]);
    setSelected(null);
  }, []);

  // Semua request ke backend lewat sini (otomatis bawa token JWT)
  const request = useCallback(
    async (path: string, options: RequestInit = {}) => {
      const res = await fetch(API + path, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.status === 401) {
        logout();
        throw new Error("Sesi habis, silakan login lagi");
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const d = data?.detail;
        throw new Error(
          typeof d === "string" ? d : res.status === 403 ? "Akses ditolak (role tidak cukup)" : `Error ${res.status}`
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
      const list: Item[] = Array.isArray(data) ? data : data?.items ?? data?.data ?? [];
      setItems(list);
      setOnline(true);
    } catch (e) {
      setOnline(false);
      notify(e instanceof Error ? e.message : "Gagal memuat data", true);
    }
  }, [request]);

  useEffect(() => {
    if (token) loadItems();
  }, [token, loadItems]);

  // ===== LOGIN =====
  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(API + "/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Login gagal");
      localStorage.setItem("token", data.access_token);
      setToken(data.access_token);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Tidak bisa terhubung ke server", true);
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
      if (!v) throw new Error(`${f.label} wajib diisi`);
      body[f.key] = f.type === "number" ? Number(v) : v;
    }
    return body;
  };

  // ===== GET by ID =====
  async function handleLoadById() {
    if (!targetId.trim()) return notify("Masukkan ID dulu", true);
    try {
      const item = await request(`${ITEMS_URL}/${targetId}`);
      fillForm({ id: Number(targetId), ...item });
      notify("Data berhasil dimuat");
    } catch (e) {
      setIdStatus("missing");
      notify(e instanceof Error ? e.message : "ID tidak ditemukan", true);
    }
  }

  // ===== POST =====
  async function handleCreate() {
    try {
      const created = await request(ITEMS_URL, { method: "POST", body: JSON.stringify(buildBody()) });
      notify("Data berhasil ditambahkan");
      if (created?.id) {
        setTargetId(String(created.id));
        setIdStatus("found");
      }
      loadItems();
    } catch (e) {
      notify(e instanceof Error ? e.message : "Gagal menambah data", true);
    }
  }

  // ===== PUT =====
  async function handleUpdate() {
    if (!targetId.trim()) return notify("Isi Target ID atau pilih data dulu", true);
    try {
      await request(`${ITEMS_URL}/${targetId}`, { method: "PUT", body: JSON.stringify(buildBody()) });
      notify("Data berhasil diperbarui");
      loadItems();
    } catch (e) {
      notify(e instanceof Error ? e.message : "Gagal memperbarui data", true);
    }
  }

  // ===== DELETE =====
  async function handleDelete() {
    if (!targetId.trim()) return notify("Isi Target ID atau pilih data dulu", true);
    if (!confirm(`Hapus data dengan ID ${targetId}?`)) return;
    try {
      await request(`${ITEMS_URL}/${targetId}`, { method: "DELETE" });
      notify("Data berhasil dihapus");
      setSelected(null);
      clearForm();
      loadItems();
    } catch (e) {
      notify(e instanceof Error ? e.message : "Gagal menghapus data", true);
    }
  }

  if (!ready) return null;

  // ===================== HALAMAN LOGIN =====================
  if (!token) {
    return (
      <>
        <style>{css}</style>
        <div className="login-wrap">
          <form className="login-card" onSubmit={handleLogin}>
            <div className="awning" aria-hidden="true" />
            <h1>Toko Roti</h1>
            <p>Silakan login untuk melanjutkan</p>
            {notice && <div className={`notice ${notice.error ? "err" : "ok"}`}>{notice.text}</div>}
            <label>Username</label>
            <input value={username} onChange={(e) => setUsername(e.target.value)} required />
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button className="btn dark" disabled={loading}>{loading ? "Memproses..." : "Masuk"}</button>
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
          <div className="awning" aria-hidden="true" />
          <h2>Toko Roti</h2>
          <button className={view === "dashboard" ? "nav active" : "nav"} onClick={() => setView("dashboard")}>
            Dashboard <span className="badge">{items.length}</span>
          </button>
          <button className={view === "form" ? "nav active" : "nav"} onClick={() => setView("form")}>
            Form Isian Data
          </button>
          <button className="nav logout" onClick={logout}>Logout</button>
        </aside>

        <main className="main">
          {notice && <div className={`notice ${notice.error ? "err" : "ok"}`}>{notice.text}</div>}

          {view === "dashboard" ? (
            <>
              <header>
                <div>
                  <h1>Dashboard Data Item</h1>
                  <p>Ringkasan dan daftar lengkap data yang tersimpan di server</p>
                </div>
              </header>

              <section className="stats">
                <div className="stat green"><span>TOTAL RECORD</span><b>{items.length} Data</b></div>
                <div className="stat blue"><span>SELECTED ID</span><b>{selected ? selected.id : "-"}</b></div>
                <div className="stat yellow">
                  <span>KONEKSI API</span>
                  <b>{online === null ? "MENGECEK..." : online ? "TERHUBUNG" : "TERPUTUS"}</b>
                </div>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <b>DAFTAR DATA</b>
                  <button className="link" onClick={loadItems}>Refresh Table</button>
                </div>
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>ID</th>
                        {FIELDS.map((f) => <th key={f.key}>{f.label.toUpperCase()}</th>)}
                        <th>AKSI</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.length === 0 ? (
                        <tr><td colSpan={FIELDS.length + 2} className="empty">Belum ada data.</td></tr>
                      ) : (
                        items.map((it) => (
                          <tr key={it.id} className={selected?.id === it.id ? "sel" : ""} onClick={() => setSelected(it)}>
                            <td>{it.id}</td>
                            {FIELDS.map((f) => <td key={f.key}>{String(it[f.key] ?? "")}</td>)}
                            <td>
                              <button
                                className="btn red small"
                                onClick={(e) => { e.stopPropagation(); fillForm(it); setView("form"); }}
                              >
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

              <section className="panel pad">
                <b className="small-title">PREVIEW JSON SELECTED ITEM (ID {selected ? selected.id : "-"})</b>
                <pre>{selected ? JSON.stringify(selected, null, 2) : "Belum ada data terpilih."}</pre>
              </section>
            </>
          ) : (
            <>
              <header>
                <div>
                  <h1>Form Entri &amp; Edit Data</h1>
                  <p>Kelola data secara real-time</p>
                </div>
              </header>

              <section className="panel pad">
                <div className="row-between">
                  <b>TARGET ID</b>
                  {idStatus === "found" && <span className="tag ok">ID Sudah Terdaftar</span>}
                  {idStatus === "missing" && <span className="tag err">ID Belum Terdaftar</span>}
                </div>
                <div className="id-row">
                  <input
                    placeholder="Masukkan ID..."
                    value={targetId}
                    onChange={(e) => { setTargetId(e.target.value); setIdStatus("unknown"); }}
                  />
                  <button className="btn dark" onClick={handleLoadById}>Muat Data (GET)</button>
                </div>
              </section>

              <section className="panel pad">
                <div className="row-between">
                  <b>Input / Edit Data Item</b>
                  <button className="link" onClick={clearForm}>Kosongkan Form</button>
                </div>
                <div className="grid">
                  {FIELDS.map((f) => (
                    <div key={f.key} className="field">
                      <label>{f.label}</label>
                      <input
                        type={f.type}
                        placeholder={f.placeholder}
                        value={form[f.key]}
                        onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                      />
                    </div>
                  ))}
                </div>
                <div className="actions">
                  <button className="btn green-d" onClick={handleCreate}>Tambah Baru (POST)</button>
                  <button className="btn amber" onClick={handleUpdate}>Perbarui (PUT)</button>
                  <button className="btn red" onClick={handleDelete}>Hapus Data</button>
                </div>
              </section>
            </>
          )}
        </main>
      </div>
    </>
  );
}

const css = `
*{box-sizing:border-box}
:root{
  --cream:#fbf3e4;--paper:#fffbf2;--crumb:#f4e8d0;--line:#e6d5b8;
  --ink:#3a2415;--muted:#7d6450;
  --berry:#b23a48;--honey:#d9972b;--pistachio:#4e6b3c;--espresso:#3a2415;
  --font-head:var(--font-display),Georgia,serif;
  --font-text:var(--font-body),system-ui,sans-serif;
}
body{margin:0;font-family:var(--font-text);background:var(--cream);color:var(--ink);line-height:1.5}
h1,h2{font-family:var(--font-head);font-weight:400}
button:focus-visible,input:focus-visible{outline:3px solid var(--honey);outline-offset:2px}

/* kanopi toko: ciri khas halaman ini */
.awning{
  height:38px;
  background:repeating-linear-gradient(90deg,var(--berry) 0 32px,var(--paper) 32px 64px);
  -webkit-mask:linear-gradient(#000 0 0) top/100% calc(100% - 14px) no-repeat,radial-gradient(circle 16px at 16px 0,#000 98%,#0000) bottom/32px 14px repeat-x;
  mask:linear-gradient(#000 0 0) top/100% calc(100% - 14px) no-repeat,radial-gradient(circle 16px at 16px 0,#000 98%,#0000) bottom/32px 14px repeat-x;
}

.layout{display:flex;min-height:100vh}
.sidebar{width:240px;background:var(--paper);border-right:1px solid var(--line);padding:20px 14px;display:flex;flex-direction:column;gap:6px}
.sidebar .awning{margin:-20px -14px 14px}
.sidebar h2{margin:0 0 14px;font-size:24px;padding-bottom:14px;border-bottom:1px dashed var(--line);color:var(--berry)}
.nav{display:flex;justify-content:space-between;align-items:center;border:0;background:none;color:var(--ink);padding:11px 14px;border-radius:999px;cursor:pointer;font-family:inherit;font-size:15px;font-weight:600;text-align:left;transition:background .15s}
.nav:hover{background:var(--crumb)}
.nav.active{background:var(--espresso);color:var(--cream)}
.nav.active .badge{background:var(--honey);border-color:var(--honey);color:var(--espresso)}
.nav.logout{margin-top:auto;color:var(--berry)}
.nav.logout:hover{background:#f7dfe0}
.badge{background:var(--crumb);border:1px solid var(--line);border-radius:999px;padding:1px 10px;font-size:12px;font-weight:700}

.main{flex:1;padding:30px 36px;max-width:1200px;min-width:0}
header{border-bottom:2px dotted var(--line);margin-bottom:24px;padding-bottom:16px}
header h1{margin:0;font-size:32px;color:var(--espresso)}
header p{margin:4px 0 0;color:var(--muted);font-size:15px}

.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px;margin-bottom:24px}
.stat{border-radius:18px;padding:20px 22px;border:1px solid rgba(58,36,21,.12);display:grid;gap:8px;color:var(--espresso)}
.stat span{font-size:13px;font-weight:700;letter-spacing:.04em}
.stat b{font-family:var(--font-head);font-weight:400;font-size:28px}
.green{background:#d3e4b4}.blue{background:#f3c9c4}.yellow{background:#f7dc8c}

.panel{background:var(--paper);border:1px solid var(--line);border-radius:18px;box-shadow:0 2px 0 var(--line);margin-bottom:24px;overflow:hidden}
.panel.pad{padding:22px}
.panel-head{display:flex;justify-content:space-between;align-items:center;padding:14px 20px;background:var(--crumb);border-bottom:1px solid var(--line)}
.scroll{overflow-x:auto}
table{width:100%;border-collapse:collapse}
th{background:var(--paper);color:var(--muted);text-align:left;font-size:12px;letter-spacing:.05em;padding:12px 20px;border-bottom:2px solid var(--line)}
td{padding:13px 20px;font-size:15px;border-top:1px solid #f0e4cc}
tbody tr{cursor:pointer;transition:background .12s}
tbody tr:hover{background:#fdf1d8}
tr.sel{background:#fbe6b0;font-weight:700}
.empty{text-align:center;color:var(--muted);font-style:italic;padding:34px}
pre{background:var(--espresso);color:#f6e7c9;border-radius:12px;padding:16px;font-size:13px;overflow:auto;margin:12px 0 0}
.small-title{font-size:13px;color:var(--muted)}
.link{background:none;border:0;color:var(--berry);text-decoration:underline;text-underline-offset:3px;font-weight:700;font-size:13px;cursor:pointer;font-family:inherit}
.link:hover{color:var(--espresso)}

.btn{border:0;border-radius:999px;padding:12px 22px;color:#fff;font-weight:800;font-family:inherit;font-size:14px;cursor:pointer;box-shadow:0 3px 0 rgba(58,36,21,.28);transition:transform .1s,box-shadow .1s}
.btn:hover{transform:translateY(-1px)}
.btn:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(58,36,21,.28)}
.btn:disabled{opacity:.6;cursor:wait}
.btn.small{padding:7px 14px;font-size:12px}
.dark{background:var(--espresso)}.red{background:var(--berry)}.amber{background:var(--honey);color:var(--espresso)}.green-d{background:var(--pistachio)}

input{width:100%;padding:12px 14px;border:1.5px solid var(--line);background:#fff;color:var(--ink);border-radius:12px;font-size:15px;font-family:inherit}
input::placeholder{color:#b09b82}
input:focus{border-color:var(--honey);outline:none;box-shadow:0 0 0 3px rgba(217,151,43,.25)}
label{display:block;font-weight:700;font-size:14px;margin:0 0 6px}
.row-between{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;gap:10px;flex-wrap:wrap}
.id-row{display:flex;gap:10px}
.id-row input{flex:1}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;margin-bottom:22px}
.actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px}
.tag{font-size:12px;font-weight:700;padding:4px 12px;border-radius:999px}
.tag.ok{background:#dcebc5;color:#33501f}.tag.err{background:#f7d9db;color:#7d2230}
.notice{padding:12px 16px;border-radius:12px;margin-bottom:16px;font-size:14px;font-weight:600}
.notice.ok{background:#dcebc5;color:#33501f;border:1px solid #bcd49a}.notice.err{background:#f7d9db;color:#7d2230;border:1px solid #e6aeb3}

.login-wrap{min-height:100vh;display:grid;place-items:center;padding:20px;background:radial-gradient(circle at 20% 15%,#fff7e6 0,transparent 45%),radial-gradient(circle at 85% 90%,#f4e0b8 0,transparent 40%),var(--cream)}
.login-card{background:var(--paper);padding:32px;border-radius:22px;width:100%;max-width:380px;display:grid;gap:8px;border:1px solid var(--line);box-shadow:0 6px 0 var(--line),0 18px 40px rgba(58,36,21,.12);overflow:hidden}
.login-card .awning{margin:-32px -32px 10px}
.login-card h1{margin:0;font-size:34px;color:var(--berry)}
.login-card p{margin:0 0 10px;color:var(--muted);font-size:15px}
.login-card .btn{margin-top:12px}

@media (max-width:760px){
  .layout{flex-direction:column}
  .sidebar{width:100%;flex-direction:row;flex-wrap:wrap;align-items:center;border-right:0;border-bottom:1px solid var(--line);padding:0 12px 12px}
  .sidebar .awning{flex:0 0 calc(100% + 24px);margin:0 -12px 8px}
  .sidebar h2{flex:0 0 100%;border-bottom:0;margin:0 0 4px;padding:0}
  .nav.logout{margin-top:0;margin-left:auto}
  .main{padding:22px 16px}
}
@media (prefers-reduced-motion:reduce){.btn,.nav,tbody tr{transition:none}.btn:hover{transform:none}}
`;