import sqlite3
from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Literal, Optional
from datetime import datetime, timedelta, timezone
from jose import JWTError, jwt
from passlib.context import CryptContext

# FASTAPI
app = FastAPI(
    title="FastAPI CRUD + JWT (SQLite)",
    version="1.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        # Situs ROTI (Muzakkery): Live Server VS Code (5500) dan server statis lain
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        "http://localhost:8080",
        "http://127.0.0.1:8080",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# JWT CONFIGURATION
SECRET_KEY = "RotiBakarSetoJosjis"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 5

# DATABASE SQLITE SETUP
DB_PATH = "gudangku.db"

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS items (
            id INTEGER PRIMARY KEY,
            nama_barang TEXT NOT NULL,
            stok INTEGER NOT NULL,
            harga INTEGER NOT NULL,
            keterangan TEXT NOT NULL
        )
    """)
    # Checkout (simulasi): pesanan + rincian barang. Harga disalin saat pesan
    # supaya riwayat tidak berubah kalau harga barang diubah admin.
    conn.execute("""
        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL,
            nama_penerima TEXT NOT NULL,
            telepon TEXT NOT NULL,
            alamat TEXT NOT NULL,
            metode_bayar TEXT NOT NULL,
            status TEXT NOT NULL,
            total INTEGER NOT NULL,
            created_at TEXT NOT NULL
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS order_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL REFERENCES orders(id),
            item_id INTEGER NOT NULL,
            nama_barang TEXT NOT NULL,
            harga INTEGER NOT NULL,
            qty INTEGER NOT NULL
        )
    """)
    conn.commit()
    conn.close()

# Buat tabel otomatis saat server menyala
init_db()

# PASSWORD HASH
pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto"
)

# HTTP BEARER
security = HTTPBearer()

# MODEL DATA
class Item(BaseModel):
    nama_barang: str
    stok: int
    harga: int
    keterangan: str

# MODEL LOGIN
class LoginRequest(BaseModel):
    username: str
    password: str

# SIMULASI DATABASE USER
users_db = {
    "admin": {
        "username": "admin",
        "hashed_password": pwd_context.hash("seto123"),
        "role": "admin",
    },
    "customer": {
        "username": "customer",
        "hashed_password": pwd_context.hash("customer123"),
        "role": "customer",
    },
}

# VERIFY PASSWORD
def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return pwd_context.verify(plain_password, hashed_password)
    except Exception:
        return False

# CREATE JWT TOKEN
def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    expire = (
        datetime.now(timezone.utc)
        + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    )
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

# GET CURRENT USER
def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Token tidak valid atau telah kedaluwarsa.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")
        role = payload.get("role")
        if not username or not role:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = users_db.get(username)
    if user is None:
        raise credentials_exception
    return user

# ROOT
@app.get("/")
async def root():
    return {
        "message": "FastAPI CRUD API is running",
        "authentication": "JWT",
        "database": "SQLite (gudangku.db)"
    }

# LOGIN
@app.post("/login")
async def login(request: LoginRequest):
    user = users_db.get(request.username)
    if user is None or not verify_password(request.password, user["hashed_password"]):
        raise HTTPException(
            status_code=401,
            detail="Username atau password salah",
        )
    access_token = create_access_token({
        "sub": user["username"],
        "role": user["role"],
    })
    return {
        "access_token": access_token,
        "token_type": "bearer",
    }

# CEK USER LOGIN
@app.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "username": current_user["username"],
        "role": current_user["role"],
    }

# CREATE - POST (WAJIB JWT)
@app.post("/items/{item_id}")
async def create_item(
    item_id: int,
    item: Item,
    current_user: dict = Depends(get_current_user)
):
    conn = get_db()
    existing = conn.execute("SELECT id FROM items WHERE id = ?", (item_id,)).fetchone()
    if existing:
        conn.close()
        raise HTTPException(status_code=409, detail="Item already exists")

    conn.execute(
        "INSERT INTO items (id, nama_barang, stok, harga, keterangan) VALUES (?, ?, ?, ?, ?)",
        (item_id, item.nama_barang, item.stok, item.harga, item.keterangan),
    )
    conn.commit()
    conn.close()

    return {
        "message": f"Item created successfully by {current_user['username']}",
        "item": item.model_dump(),
    }

# READ ALL - GET
@app.get("/items")
async def list_items():
    conn = get_db()
    rows = conn.execute("SELECT id, nama_barang, stok, harga, keterangan FROM items ORDER BY id ASC").fetchall()
    conn.close()
    return [dict(row) for row in rows]

# READ - GET BY ID
@app.get("/items/{item_id}")
async def read_item(item_id: int):
    conn = get_db()
    row = conn.execute(
        "SELECT nama_barang, stok, harga, keterangan FROM items WHERE id = ?",
        (item_id,),
    ).fetchone()
    conn.close()

    if row is None:
        raise HTTPException(status_code=404, detail="Item nggak Ada")

    return {
        "item_id": item_id,
        "item": dict(row),
    }

# UPDATE - PUT (WAJIB JWT)
@app.put("/items/{item_id}")
async def update_item(
    item_id: int,
    item: Item,
    current_user: dict = Depends(get_current_user)
):
    conn = get_db()
    existing = conn.execute("SELECT id FROM items WHERE id = ?", (item_id,)).fetchone()
    if existing is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Item not found")

    conn.execute(
        "UPDATE items SET nama_barang = ?, stok = ?, harga = ?, keterangan = ? WHERE id = ?",
        (item.nama_barang, item.stok, item.harga, item.keterangan, item_id),
    )
    conn.commit()
    conn.close()

    return {
        "message": f"Item updated successfully by {current_user['username']}",
        "item": item.model_dump(),
    }

# DELETE (WAJIB JWT)
@app.delete("/items/{item_id}")
async def delete_item(
    item_id: int,
    current_user: dict = Depends(get_current_user)
):
    conn = get_db()
    row = conn.execute(
        "SELECT nama_barang, stok, harga, keterangan FROM items WHERE id = ?",
        (item_id,),
    ).fetchone()
    if row is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Item not found")

    conn.execute("DELETE FROM items WHERE id = ?", (item_id,))
    conn.commit()
    conn.close()

    return {
        "message": f"Item deleted successfully by {current_user['username']}",
        "deleted_item": dict(row),
    }


# ===================== CHECKOUT (SIMULASI) =====================
# Tidak ada pembayaran uang sungguhan. Pesanan mengurangi stok secara atomik.
# Status: menunggu_pembayaran -> dibayar | dibatalkan ; COD langsung diproses.

class OrderLine(BaseModel):
    item_id: int
    qty: int = Field(gt=0, le=1000)

class OrderRequest(BaseModel):
    items: List[OrderLine] = Field(min_length=1, max_length=50)
    nama_penerima: str = Field(min_length=1, max_length=100)
    telepon: str = Field(pattern=r"^[0-9+ -]{5,20}$")
    alamat: str = Field(min_length=5, max_length=300)
    metode_bayar: Literal["transfer", "qris", "cod"]

def serialize_order(conn: sqlite3.Connection, row: sqlite3.Row) -> dict:
    lines = conn.execute(
        "SELECT item_id, nama_barang, harga, qty FROM order_items WHERE order_id = ? ORDER BY id ASC",
        (row["id"],),
    ).fetchall()
    order = dict(row)
    order["items"] = [dict(line) for line in lines]
    order["kode_pembayaran"] = f"SIM-{row['id']:06d}"
    return order

def load_own_order(conn: sqlite3.Connection, order_id: int, username: str) -> sqlite3.Row:
    row = conn.execute(
        "SELECT * FROM orders WHERE id = ? AND username = ?", (order_id, username)
    ).fetchone()
    if row is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Pesanan tidak ditemukan")
    return row

# BUAT PESANAN (WAJIB JWT)
@app.post("/orders", status_code=201)
async def create_order(
    request: OrderRequest,
    current_user: dict = Depends(get_current_user)
):
    # Gabungkan baris dengan barang yang sama
    wanted: dict = {}
    for line in request.items:
        wanted[line.item_id] = wanted.get(line.item_id, 0) + line.qty

    conn = get_db()
    conn.isolation_level = None  # transaksi diatur manual
    conn.execute("BEGIN IMMEDIATE")  # kunci tulis: dua pesanan tidak bisa menjual stok yang sama
    try:
        total = 0
        snapshot = []
        for item_id, qty in wanted.items():
            row = conn.execute(
                "SELECT nama_barang, stok, harga FROM items WHERE id = ?", (item_id,)
            ).fetchone()
            if row is None:
                raise HTTPException(status_code=404, detail=f"Barang #{item_id} tidak ditemukan")
            cursor = conn.execute(
                "UPDATE items SET stok = stok - ? WHERE id = ? AND stok >= ?",
                (qty, item_id, qty),
            )
            if cursor.rowcount == 0:
                raise HTTPException(
                    status_code=409,
                    detail=f"Stok {row['nama_barang']} tidak cukup (tersisa {row['stok']})",
                )
            total += row["harga"] * qty
            snapshot.append((item_id, row["nama_barang"], row["harga"], qty))

        order_status = "diproses" if request.metode_bayar == "cod" else "menunggu_pembayaran"
        cursor = conn.execute(
            "INSERT INTO orders (username, nama_penerima, telepon, alamat, metode_bayar, status, total, created_at)"
            " VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (
                current_user["username"],
                request.nama_penerima.strip(),
                request.telepon.strip(),
                request.alamat.strip(),
                request.metode_bayar,
                order_status,
                total,
                datetime.now(timezone.utc).isoformat(timespec="seconds"),
            ),
        )
        order_id = cursor.lastrowid
        conn.executemany(
            "INSERT INTO order_items (order_id, item_id, nama_barang, harga, qty) VALUES (?, ?, ?, ?, ?)",
            [(order_id, *line) for line in snapshot],
        )
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        conn.close()
        raise

    row = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
    result = serialize_order(conn, row)
    conn.close()
    return result

# RIWAYAT PESANAN SAYA (WAJIB JWT)
@app.get("/orders")
async def list_orders(current_user: dict = Depends(get_current_user)):
    conn = get_db()
    rows = conn.execute(
        "SELECT * FROM orders WHERE username = ? ORDER BY id DESC", (current_user["username"],)
    ).fetchall()
    result = [serialize_order(conn, row) for row in rows]
    conn.close()
    return result

# DETAIL PESANAN SAYA (WAJIB JWT)
@app.get("/orders/{order_id}")
async def read_order(order_id: int, current_user: dict = Depends(get_current_user)):
    conn = get_db()
    row = load_own_order(conn, order_id, current_user["username"])
    result = serialize_order(conn, row)
    conn.close()
    return result

# BAYAR (SIMULASI) - hanya mengubah status, tidak ada uang sungguhan
@app.post("/orders/{order_id}/pay")
async def pay_order(order_id: int, current_user: dict = Depends(get_current_user)):
    conn = get_db()
    row = load_own_order(conn, order_id, current_user["username"])
    if row["status"] != "menunggu_pembayaran":
        conn.close()
        raise HTTPException(status_code=409, detail="Pesanan ini tidak menunggu pembayaran")
    conn.execute("UPDATE orders SET status = 'dibayar' WHERE id = ?", (order_id,))
    conn.commit()
    row = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
    result = serialize_order(conn, row)
    conn.close()
    return result

# BATALKAN (hanya yang belum dibayar) - stok dikembalikan
@app.post("/orders/{order_id}/cancel")
async def cancel_order(order_id: int, current_user: dict = Depends(get_current_user)):
    conn = get_db()
    conn.isolation_level = None
    conn.execute("BEGIN IMMEDIATE")
    try:
        row = conn.execute(
            "SELECT * FROM orders WHERE id = ? AND username = ?", (order_id, current_user["username"])
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Pesanan tidak ditemukan")
        if row["status"] != "menunggu_pembayaran":
            raise HTTPException(status_code=409, detail="Hanya pesanan yang belum dibayar yang bisa dibatalkan")
        for line in conn.execute(
            "SELECT item_id, qty FROM order_items WHERE order_id = ?", (order_id,)
        ).fetchall():
            # Jika barang sudah dihapus admin, tidak ada stok yang dikembalikan
            conn.execute("UPDATE items SET stok = stok + ? WHERE id = ?", (line["qty"], line["item_id"]))
        conn.execute("UPDATE orders SET status = 'dibatalkan' WHERE id = ?", (order_id,))
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        conn.close()
        raise
    row = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
    result = serialize_order(conn, row)
    conn.close()
    return result
