"""Isi menu Muzakkery ke backend GudangKu lewat API (akun admin).

Pakai:  python tools/seed_roti.py [alamat_api]
Barang yang id-nya sudah ada dilewati (tidak ditimpa).
"""
import json
import sys
import urllib.error
import urllib.request

API = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8000"
ADMIN = {"username": "admin", "password": "seto123"}

MENU = [
    (1, "Roti Muzakki - Roti Coffee", 20, 18000, "Roti hangat berkulit renyah dengan aroma kopi dan krim lumer di tengahnya."),
    (2, "Pastry - Puff Pastry Berry", 15, 25000, "Pastry berlapis dengan krim vanila dan beri segar, ditaburi gula halus."),
    (3, "Dessert Box - Strawberry Cake Box", 12, 28000, "Biskuit renyah, krim vanila, dan stroberi segar dalam kotak bening."),
    (4, "Londoncake - Khas Bikini Bottom", 8, 35000, "Kue cokelat empat lapis dengan ganache pekat dan saus beri."),
    (5, "Cromboloni - Matcha", 4, 30000, "Pastry spiral berlapis dengan saus matcha dan kacang cincang."),
    (6, "Tiramisu - Lady Bos", 10, 32000, "Krim mascarpone selembut sutra dengan kopi sangrai dan kakao."),
]


def call(path, method="GET", body=None, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    req = urllib.request.Request(
        API + path, method=method, headers=headers,
        data=json.dumps(body).encode() if body is not None else None,
    )
    with urllib.request.urlopen(req) as res:
        return json.load(res)


def main():
    token = call("/login", "POST", ADMIN)["access_token"]
    for item_id, nama, stok, harga, ket in MENU:
        try:
            call(f"/items/{item_id}", "POST",
                 {"nama_barang": nama, "stok": stok, "harga": harga, "keterangan": ket}, token)
            print(f"+ {item_id} {nama}")
        except urllib.error.HTTPError as e:
            if e.code == 409:
                print(f"= {item_id} {nama} (sudah ada)")
            else:
                raise


if __name__ == "__main__":
    main()
