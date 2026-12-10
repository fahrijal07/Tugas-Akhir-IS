import sqlite3
from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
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
<<<<<<< HEAD
=======

>>>>>>> radit
# SIMULASI DATABASE USER
users_db = {
    "admin": {
        "username": "admin",
        "hashed_password": pwd_context.hash("seto123"),
        "role": "admin",
    }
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
<<<<<<< HEAD
    to_encode.update({
        "exp": expire
    })
    encoded_jwt = jwt.encode(
        to_encode,
        SECRET_KEY,
        algorithm=ALGORITHM
    )
    return encoded_jwt
# GET CURRENT USER
def get_current_user(
    credentials: HTTPAuthorizationCredentials =
        Depends(security)
):
=======
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

# GET CURRENT USER
def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
>>>>>>> radit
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
<<<<<<< HEAD
# CREATE - POST


# READ - GET ALL ITEMS
@app.get("/items")
async def read_all_items():
    return [
        {
            "id": item_id,
            **item
        }
        for item_id, item in items_db.items()
    ]


# CREATE - POST ITEM (AUTO ID)
@app.post("/items")
async def create_item_auto(
    item: Item,
    current_user: dict = Depends(get_current_user)
):
    new_id = max(items_db.keys(), default=0) + 1

    items_db[new_id] = item.model_dump()

    return {
        "id": new_id,
        **items_db[new_id]
    }


# WAJIB JWT SUDAH LOGIN
=======

# CREATE - POST (WAJIB JWT)
>>>>>>> radit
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

<<<<<<< HEAD
        "item":
            items_db[item_id],
    }
# READ - GET
# TIDAK WAJIB JWT

@app.get("/items/{item_id}")
async def read_item(item_id: int):
    if item_id not in items_db:
        raise HTTPException(
            status_code=404,
            detail="Item tidak Ada"
        )

    return {
        "id": item_id,
        **items_db[item_id]
    }

# UPDATE - PUT
# WAJIB JWT
=======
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
>>>>>>> radit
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