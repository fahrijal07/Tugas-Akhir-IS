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
    placeholder: "Contoh: Indomie Goreng"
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
      // coba JSON dulu, kalau 422 coba format form (OAuth2)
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
            <h1>FastAPI System</h1>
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