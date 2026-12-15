// Halaman pesan Muzakkery. Data, login, dan pesanan memakai API GudangKu.
(function () {
    "use strict";

    var API = window.MUZAKKERY_API;
    var LOW_STOCK = 5;
    var STORE_KEY = "muzakkery_shop_v1";

    // ---------- Util ----------
    function $(id) { return document.getElementById(id); }
    function esc(v) {
        return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }
    function rupiah(n) { return "Rp " + Number(n).toLocaleString("id-ID"); }
    function imageFor(name) {
        var n = String(name).toLowerCase();
        var list = window.MUZAKKERY_IMAGES || [];
        for (var i = 0; i < list.length; i++) if (n.indexOf(list[i].match) !== -1) return list[i].src;
        return window.MUZAKKERY_DEFAULT_IMAGE;
    }
    function stockOf(item) {
        if (item.stok <= 0) return { key: "out", label: "Habis" };
        if (item.stok <= LOW_STOCK) return { key: "low", label: "Sisa " + item.stok };
        return { key: "ok", label: "Tersedia" };
    }
    function toast(msg, isErr) {
        var el = document.createElement("div");
        el.className = "toast-msg" + (isErr ? " err" : "");
        el.textContent = msg;
        $("toasts").appendChild(el);
        setTimeout(function () { el.remove(); }, 3200);
    }
    function modal(id) { return bootstrap.Modal.getOrCreateInstance($(id)); }
    function offcanvas() { return bootstrap.Offcanvas.getOrCreateInstance($("cartPanel")); }

    // ---------- Penyimpanan lokal: keranjang dan favorit ----------
    var store = { cart: {}, favs: {} }; // cart: {itemId: qty}, favs: {itemId: true}
    try {
        var saved = JSON.parse(localStorage.getItem(STORE_KEY));
        if (saved && typeof saved === "object") {
            store.cart = saved.cart && typeof saved.cart === "object" ? saved.cart : {};
            store.favs = saved.favs && typeof saved.favs === "object" ? saved.favs : {};
        }
    } catch (e) { /* abaikan data rusak */ }
    function persist() {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* mode privat */ }
    }

    // ---------- Sesi: token hanya di memori ----------
    var session = { token: null, username: null, role: null };
    function decodeToken(t) {
        try {
            var p = t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
            return JSON.parse(atob(p));
        } catch (e) { return null; }
    }
    function setSession(token) {
        if (!token) { session = { token: null, username: null, role: null }; }
        else {
            var p = decodeToken(token) || {};
            session = { token: token, username: p.sub || null, role: p.role || null };
        }
        var on = !!session.token;
        $("loginBtn").hidden = on;
        $("userBox").hidden = !on;
        $("ordersBtn").hidden = !on;
        $("userName").textContent = session.username || "";
    }

    async function api(path, opts) {
        opts = opts || {};
        var headers = { "Content-Type": "application/json" };
        if (opts.auth && session.token) headers.Authorization = "Bearer " + session.token;
        var res;
        try {
            res = await fetch(API + path, { method: opts.method || "GET", headers: headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
        } catch (e) {
            var err = new Error("Tidak bisa terhubung ke server. Pastikan backend GudangKu berjalan.");
            err.status = 0;
            throw err;
        }
        var data = null;
        try { data = await res.json(); } catch (e) { /* tanpa body */ }
        if (!res.ok) {
            var detail = data && data.detail;
            if (Array.isArray(detail)) detail = "Data belum valid. Periksa isian formulir.";
            var e2 = new Error(detail || "Terjadi kesalahan (" + res.status + ")");
            e2.status = res.status;
            throw e2;
        }
        return data;
    }
    function sessionExpired() {
        setSession(null);
        openLogin("Sesi berakhir. Silakan masuk lagi.");
    }

    // ---------- Katalog ----------
    var items = [];
    var view = { q: "", filter: "all", sort: "default" };

    async function loadItems() {
        $("grid").innerHTML = Array(7).join("<div class='col-6 col-lg-4'><div class='skeleton'></div></div>");
        try {
            items = await api("/items");
            // Buang dari keranjang barang yang sudah tidak ada, dan jepit qty ke stok terbaru.
            var byId = {};
            items.forEach(function (i) { byId[i.id] = i; });
            Object.keys(store.cart).forEach(function (id) {
                var it = byId[id];
                if (!it || it.stok <= 0) delete store.cart[id];
                else if (store.cart[id] > it.stok) store.cart[id] = it.stok;
            });
            persist();
            renderGrid();
            renderCart();
        } catch (e) {
            $("grid").innerHTML = "<div class='col-12'><div class='state'><i class='bi bi-wifi-off fs-1'></i><p class='mt-2'>" + esc(e.message) +
                "</p><button class='btn btn-brown' id='retry'>Coba lagi</button></div></div>";
            $("retry").addEventListener("click", loadItems);
        }
    }

    function visibleItems() {
        var q = view.q.trim().toLowerCase();
        var list = items.filter(function (i) {
            if (q && (i.nama_barang + " " + (i.keterangan || "")).toLowerCase().indexOf(q) === -1) return false;
            var s = stockOf(i).key;
            if (view.filter === "available") return s !== "out";
            if (view.filter === "low") return s === "low";
            if (view.filter === "out") return s === "out";
            if (view.filter === "fav") return !!store.favs[i.id];
            return true;
        });
        var cmp = {
            name: function (a, b) { return a.nama_barang.localeCompare(b.nama_barang, "id"); },
            "price-asc": function (a, b) { return a.harga - b.harga; },
            "price-desc": function (a, b) { return b.harga - a.harga; },
            stock: function (a, b) { return b.stok - a.stok; },
        }[view.sort];
        return cmp ? list.sort(cmp) : list;
    }

    function renderGrid() {
        var list = visibleItems();
        if (!items.length) {
            $("grid").innerHTML = "<div class='col-12'><div class='state'><i class='bi bi-basket fs-1'></i><p class='mt-2'>Belum ada menu. Admin perlu menambahkan barang di GudangKu.</p></div></div>";
            return;
        }
        if (!list.length) {
            $("grid").innerHTML = "<div class='col-12'><div class='state'><i class='bi bi-search fs-1'></i><p class='mt-2'>Tidak ada menu yang cocok.</p></div></div>";
            return;
        }
        $("grid").innerHTML = list.map(function (i) {
            var s = stockOf(i);
            var fav = !!store.favs[i.id];
            return "<div class='col-6 col-lg-4'><article class='product" + (s.key === "out" ? " is-out" : "") + "'>" +
                "<button class='fav' data-fav='" + i.id + "' aria-pressed='" + fav + "' aria-label='" + (fav ? "Hapus dari favorit " : "Tambah ke favorit ") + esc(i.nama_barang) + "'>" +
                "<i class='bi " + (fav ? "bi-heart-fill" : "bi-heart") + "'></i></button>" +
                "<img class='thumb' src='" + esc(imageFor(i.nama_barang)) + "' alt='' loading='lazy'>" +
                "<div class='body'>" +
                "<h3><button class='open-detail' data-detail='" + i.id + "'>" + esc(i.nama_barang) + "</button></h3>" +
                "<span class='stock " + s.key + "'>" + esc(s.label) + "</span>" +
                "<span class='price'>" + rupiah(i.harga) + "</span>" +
                "<button class='btn btn-brown add' data-add='" + i.id + "'" + (s.key === "out" ? " disabled" : "") + ">" +
                (s.key === "out" ? "Habis" : "<i class='bi bi-bag-plus me-1'></i>Tambah") + "</button>" +
                "</div></article></div>";
        }).join("");
    }

    // ---------- Keranjang ----------
    function itemById(id) {
        for (var i = 0; i < items.length; i++) if (String(items[i].id) === String(id)) return items[i];
        return null;
    }
    function cartCount() { return Object.keys(store.cart).reduce(function (a, k) { return a + store.cart[k]; }, 0); }
    function cartTotal() {
        return Object.keys(store.cart).reduce(function (a, k) {
            var it = itemById(k);
            return a + (it ? it.harga * store.cart[k] : 0);
        }, 0);
    }
    function addToCart(id, qty) {
        var it = itemById(id);
        if (!it || it.stok <= 0) return false;
        var next = Math.min((store.cart[id] || 0) + qty, it.stok);
        var capped = (store.cart[id] || 0) + qty > it.stok;
        store.cart[id] = next;
        persist();
        renderCart();
        toast(capped ? "Stok " + it.nama_barang + " hanya " + it.stok + "." : it.nama_barang + " masuk keranjang.");
        return true;
    }
    function setQty(id, qty) {
        var it = itemById(id);
        if (!it) return;
        if (qty <= 0) delete store.cart[id];
        else store.cart[id] = Math.min(qty, it.stok);
        persist();
        renderCart();
    }
    function renderCart() {
        var n = cartCount();
        $("cartBadge").hidden = n === 0;
        $("cartBadge").textContent = n;
        var ids = Object.keys(store.cart).filter(function (id) { return itemById(id); });
        $("checkoutBtn").disabled = ids.length === 0;
        $("cartTotal").textContent = rupiah(cartTotal());
        if (!ids.length) {
            $("cartLines").innerHTML = "<div class='state'><i class='bi bi-bag fs-1'></i><p class='mt-2'>Keranjang masih kosong.</p></div>";
            return;
        }
        $("cartLines").innerHTML = ids.map(function (id) {
            var it = itemById(id), q = store.cart[id];
            return "<div class='cart-line'><img src='" + esc(imageFor(it.nama_barang)) + "' alt=''>" +
                "<div class='info'><div class='name'>" + esc(it.nama_barang) + "</div>" +
                "<div class='text-muted small'>" + rupiah(it.harga) + "</div>" +
                "<div class='d-flex align-items-center gap-2 mt-1'>" +
                "<div class='stepper'><button data-dec='" + id + "' aria-label='Kurangi'>&minus;</button><output>" + q + "</output>" +
                "<button data-inc='" + id + "' aria-label='Tambah'" + (q >= it.stok ? " disabled" : "") + ">+</button></div>" +
                "<button class='btn btn-link text-danger p-0 ms-auto' data-del='" + id + "'>Hapus</button></div></div>" +
                "<div class='fw-bold'>" + rupiah(it.harga * q) + "</div></div>";
        }).join("");
    }

    // ---------- Detail ----------
    function openDetail(id) {
        var it = itemById(id);
        if (!it) return;
        var s = stockOf(it), qty = 1;
        $("detailTitle").textContent = it.nama_barang;
        $("detailBody").innerHTML =
            "<div class='row g-4'><div class='col-md-6'><img class='detail-img' src='" + esc(imageFor(it.nama_barang)) + "' alt='" + esc(it.nama_barang) + "'></div>" +
            "<div class='col-md-6'><span class='stock " + s.key + "'>" + esc(s.label) + "</span>" +
            "<div class='price fs-3 my-2'>" + rupiah(it.harga) + "</div>" +
            "<p>" + esc(it.keterangan || "Belum ada keterangan.") + "</p>" +
            (s.key === "out" ? "<p class='text-danger fw-bold'>Stok habis.</p>" :
                "<div class='d-flex align-items-center gap-3 flex-wrap'><div class='stepper'><button id='dDec' aria-label='Kurangi'>&minus;</button><output id='dQty'>1</output><button id='dInc' aria-label='Tambah'>+</button></div>" +
                "<button class='btn btn-brown' id='dAdd'><i class='bi bi-bag-plus me-1'></i>Tambah ke keranjang</button></div>") +
            "</div></div>";
        if (s.key !== "out") {
            var out = $("dQty");
            function sync() {
                out.textContent = qty;
                $("dDec").disabled = qty <= 1;
                $("dInc").disabled = qty >= it.stok;
            }
            $("dDec").addEventListener("click", function () { qty = Math.max(1, qty - 1); sync(); });
            $("dInc").addEventListener("click", function () { qty = Math.min(it.stok, qty + 1); sync(); });
            $("dAdd").addEventListener("click", function () { if (addToCart(it.id, qty)) modal("detailModal").hide(); });
            sync();
        }
        modal("detailModal").show();
    }

    // ---------- Login ----------
    function openLogin(note) {
        var n = $("loginNote");
        n.textContent = note || "";
        n.classList.toggle("d-none", !note);
        $("loginErr").classList.add("d-none");
        $("loginPass").value = "";
        modal("loginModal").show();
    }
    var afterLogin = null;
    $("loginForm").addEventListener("submit", async function (e) {
        e.preventDefault();
        var u = $("loginUser").value.trim(), p = $("loginPass").value;
        var err = $("loginErr");
        err.classList.add("d-none");
        if (!u || !p) { err.textContent = "Username dan password wajib diisi."; err.classList.remove("d-none"); return; }
        $("loginSubmit").disabled = true;
        try {
            var res = await api("/login", { method: "POST", body: { username: u, password: p } });
            var payload = decodeToken(res.access_token) || {};
            if (payload.role !== "customer") {
                err.textContent = "Akun ini bukan akun customer. Gunakan akun customer untuk memesan.";
                err.classList.remove("d-none");
                return;
            }
            setSession(res.access_token);
            $("loginPass").value = "";
            modal("loginModal").hide();
            toast("Halo, " + session.username + "!");
            if (afterLogin) { var f = afterLogin; afterLogin = null; f(); }
        } catch (ex) {
            err.textContent = ex.message;
            err.classList.remove("d-none");
        } finally {
            $("loginSubmit").disabled = false;
        }
    });
    $("loginBtn").addEventListener("click", function () { afterLogin = null; openLogin(""); });
    $("logoutBtn").addEventListener("click", function () { setSession(null); toast("Anda sudah keluar."); });

    // ---------- Checkout ----------
    function openCheckout() {
        var ids = Object.keys(store.cart).filter(function (id) { return itemById(id); });
        if (!ids.length) return;
        offcanvas().hide();
        var lines = ids.map(function (id) {
            var it = itemById(id);
            return "<div class='d-flex justify-content-between small py-1'><span>" + esc(it.nama_barang) + " &times; " + store.cart[id] + "</span><span>" + rupiah(it.harga * store.cart[id]) + "</span></div>";
        }).join("");
        $("checkoutBody").innerHTML =
            "<form id='coForm' novalidate><div class='row g-4'><div class='col-md-7'>" +
            "<div class='mb-3'><label class='form-label' for='coNama'>Nama penerima</label><input class='form-control' id='coNama' maxlength='100' required><div class='invalid-feedback'>Nama wajib diisi.</div></div>" +
            "<div class='mb-3'><label class='form-label' for='coTelp'>Telepon</label><input class='form-control' id='coTelp' inputmode='tel' maxlength='20' placeholder='0812 3456 7890' required><div class='invalid-feedback'>Nomor telepon 5-20 karakter: angka, +, spasi, atau -.</div></div>" +
            "<div class='mb-3'><label class='form-label' for='coAlamat'>Alamat</label><textarea class='form-control' id='coAlamat' rows='3' maxlength='300' required></textarea><div class='invalid-feedback'>Alamat minimal 5 karakter.</div></div>" +
            "<div class='mb-1 fw-semibold'>Metode pembayaran (simulasi)</div><div class='d-grid gap-2'>" +
            "<label class='pay-opt'><input type='radio' name='pay' value='transfer' checked> Transfer bank</label>" +
            "<label class='pay-opt'><input type='radio' name='pay' value='qris'> QRIS</label>" +
            "<label class='pay-opt'><input type='radio' name='pay' value='cod'> Bayar di tempat (COD)</label></div></div>" +
            "<div class='col-md-5'><div class='order-card'><div class='fw-bold mb-2'>Ringkasan</div>" + lines +
            "<hr><div class='d-flex justify-content-between fw-bold'><span>Total</span><span>" + rupiah(cartTotal()) + "</span></div></div>" +
            "<div class='text-danger small d-none' id='coErr' role='alert'></div>" +
            "<button class='btn btn-brown w-100 mt-2' type='submit' id='coSubmit'>Buat pesanan</button>" +
            "<p class='small text-muted mt-2 mb-0'>Stok berkurang saat pesanan dibuat. Tidak ada pembayaran sungguhan.</p></div></div></form>";
        $("coForm").addEventListener("submit", submitOrder);
        modal("checkoutModal").show();
    }

    async function submitOrder(e) {
        e.preventDefault();
        var nama = $("coNama").value.trim(), telp = $("coTelp").value.trim(), alamat = $("coAlamat").value.trim();
        var okNama = nama.length >= 1, okTelp = /^[0-9+ -]{5,20}$/.test(telp), okAlamat = alamat.length >= 5;
        $("coNama").classList.toggle("is-invalid", !okNama);
        $("coTelp").classList.toggle("is-invalid", !okTelp);
        $("coAlamat").classList.toggle("is-invalid", !okAlamat);
        if (!(okNama && okTelp && okAlamat)) return;

        var body = {
            items: Object.keys(store.cart).map(function (id) { return { item_id: Number(id), qty: store.cart[id] }; }),
            nama_penerima: nama, telepon: telp, alamat: alamat,
            metode_bayar: document.querySelector("input[name=pay]:checked").value,
        };
        var btn = $("coSubmit"), err = $("coErr");
        btn.disabled = true;
        err.classList.add("d-none");
        try {
            var order = await api("/orders", { method: "POST", auth: true, body: body });
            store.cart = {};
            persist();
            renderCart();
            showOrderDone(order);
            loadItems(); // stok baru
        } catch (ex) {
            if (ex.status === 401) { modal("checkoutModal").hide(); afterLogin = openCheckout; sessionExpired(); return; }
            err.textContent = ex.message;
            err.classList.remove("d-none");
            if (ex.status === 409 || ex.status === 404) loadItems();
        } finally {
            btn.disabled = false;
        }
    }

    function showOrderDone(order) {
        var needPay = order.status === "menunggu_pembayaran";
        $("checkoutBody").innerHTML =
            "<div class='text-center py-3'><i class='bi bi-check-circle-fill text-success' style='font-size:3rem'></i>" +
            "<h3 class='h4 fw-bold mt-2'>Pesanan dibuat</h3>" +
            "<p class='mb-1'>Kode pembayaran: <span class='pay-code'>" + esc(order.kode_pembayaran) + "</span></p>" +
            "<p class='mb-1'>Total: <strong>" + rupiah(order.total) + "</strong></p>" +
            "<p>Status: <span class='status " + esc(order.status) + "'>" + statusLabel(order.status) + "</span></p>" +
            (needPay ? "<button class='btn btn-brown me-2' id='payNow'>Bayar sekarang (simulasi)</button>" : "") +
            "<button class='btn btn-ghost' id='seeOrders'>Lihat pesanan</button></div>";
        if (needPay) $("payNow").addEventListener("click", async function () {
            try { var o = await api("/orders/" + order.id + "/pay", { method: "POST", auth: true }); showOrderDone(o); toast("Pembayaran simulasi berhasil."); }
            catch (ex) { handleAuthErr(ex); }
        });
        $("seeOrders").addEventListener("click", function () { modal("checkoutModal").hide(); openOrders(); });
    }

    // ---------- Pesanan saya ----------
    function statusLabel(s) {
        return { menunggu_pembayaran: "Menunggu pembayaran", dibayar: "Dibayar", diproses: "Diproses", dibatalkan: "Dibatalkan" }[s] || s;
    }
    function handleAuthErr(ex) {
        if (ex.status === 401) sessionExpired(); else toast(ex.message, true);
    }
    async function openOrders() {
        if (!session.token) { afterLogin = openOrders; openLogin("Masuk untuk melihat pesanan."); return; }
        $("ordersBody").innerHTML = "<div class='state'>Memuat...</div>";
        modal("ordersModal").show();
        try {
            var list = await api("/orders", { auth: true });
            if (!list.length) { $("ordersBody").innerHTML = "<div class='state'><i class='bi bi-receipt fs-1'></i><p class='mt-2'>Belum ada pesanan.</p></div>"; return; }
            $("ordersBody").innerHTML = list.map(function (o) {
                return "<div class='order-card'><div class='d-flex flex-wrap gap-2 align-items-center mb-2'>" +
                    "<span class='pay-code'>" + esc(o.kode_pembayaran) + "</span>" +
                    "<span class='status " + esc(o.status) + "'>" + statusLabel(o.status) + "</span>" +
                    "<span class='ms-auto small text-muted'>" + esc(new Date(o.created_at).toLocaleString("id-ID")) + "</span></div>" +
                    o.items.map(function (l) { return "<div class='small'>" + esc(l.nama_barang) + " &times; " + l.qty + "</div>"; }).join("") +
                    "<div class='d-flex align-items-center mt-2 gap-2 flex-wrap'><strong>" + rupiah(o.total) + "</strong>" +
                    (o.status === "menunggu_pembayaran" ?
                        "<span class='ms-auto d-flex gap-2'><button class='btn btn-brown btn-sm' data-pay='" + o.id + "'>Bayar</button><button class='btn btn-ghost btn-sm' data-cancel='" + o.id + "'>Batalkan</button></span>" : "") +
                    "</div></div>";
            }).join("");
        } catch (ex) {
            $("ordersBody").innerHTML = "";
            modal("ordersModal").hide();
            handleAuthErr(ex);
        }
    }
    $("ordersBody").addEventListener("click", async function (e) {
        var pay = e.target.closest("[data-pay]"), cancel = e.target.closest("[data-cancel]");
        if (!pay && !cancel) return;
        var id = (pay || cancel).dataset.pay || (pay || cancel).dataset.cancel;
        (pay || cancel).disabled = true;
        try {
            await api("/orders/" + id + (pay ? "/pay" : "/cancel"), { method: "POST", auth: true });
            toast(pay ? "Pembayaran simulasi berhasil." : "Pesanan dibatalkan, stok dikembalikan.");
            openOrders();
            if (cancel) loadItems();
        } catch (ex) { handleAuthErr(ex); }
    });

    // ---------- Event umum ----------
    $("grid").addEventListener("click", function (e) {
        var add = e.target.closest("[data-add]"), fav = e.target.closest("[data-fav]"), det = e.target.closest("[data-detail]");
        if (add) addToCart(add.dataset.add, 1);
        else if (fav) {
            var id = fav.dataset.fav;
            if (store.favs[id]) delete store.favs[id]; else store.favs[id] = true;
            persist();
            renderGrid();
        } else if (det) openDetail(det.dataset.detail);
    });
    $("cartLines").addEventListener("click", function (e) {
        var inc = e.target.closest("[data-inc]"), dec = e.target.closest("[data-dec]"), del = e.target.closest("[data-del]");
        if (inc) setQty(inc.dataset.inc, (store.cart[inc.dataset.inc] || 0) + 1);
        else if (dec) setQty(dec.dataset.dec, (store.cart[dec.dataset.dec] || 0) - 1);
        else if (del) setQty(del.dataset.del, 0);
    });
    $("cartBtn").addEventListener("click", function () { offcanvas().show(); });
    $("checkoutBtn").addEventListener("click", function () {
        if (!session.token) { afterLogin = openCheckout; offcanvas().hide(); openLogin("Masuk dulu untuk checkout."); return; }
        openCheckout();
    });
    $("ordersBtn").addEventListener("click", openOrders);
    var timer;
    $("searchInput").addEventListener("input", function (e) {
        clearTimeout(timer);
        var v = e.target.value;
        timer = setTimeout(function () { view.q = v; renderGrid(); }, 250);
    });
    $("sortSelect").addEventListener("change", function (e) { view.sort = e.target.value; renderGrid(); });
    $("chips").addEventListener("click", function (e) {
        var c = e.target.closest("[data-filter]");
        if (!c) return;
        view.filter = c.dataset.filter;
        document.querySelectorAll("#chips .chip").forEach(function (x) { x.setAttribute("aria-pressed", String(x === c)); });
        renderGrid();
    });

    // Masuk dari GudangKu: token datang lewat URL fragment (#token=...).
    // Hapus dari address bar dulu, lalu pakai hanya jika berupa token customer yang belum kedaluwarsa.
    setSession(null);
    var m = /[#&]token=([^&]+)/.exec(location.hash);
    if (m) {
        history.replaceState(null, "", location.pathname + location.search);
        var tok = decodeURIComponent(m[1]);
        var pl = decodeToken(tok);
        if (pl && pl.role === "customer" && pl.exp * 1000 > Date.now()) {
            setSession(tok);
            toast("Halo, " + session.username + "!");
        }
    }
    renderCart();
    loadItems();
})();
