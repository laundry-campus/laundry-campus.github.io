# Website Laundry Campus

Repositori proyek akhir mata kuliah **ER234302 Pemrograman Web (Kelas M)** — Semester Gasal 2026/2027.

- **Situs publik:** https://laundry-campus.github.io
- **Mitra UMKM:** Laundry Campus, Jl. Keputih Utara No.75B, Keputih, Kec. Sukolilo, Surabaya (Pemilik: Ibu Dina W. K.S.)
- **Jam buka toko:** Setiap hari 06.00–20.00 WIB (libur hanya saat Lebaran)

---

## Anggota Kelompok 3 & Pembagian Tugas

| No | Nama Lengkap | NRP | Akun GitHub | Peran & Berkas yang Dipegang |
| :-: |---|---|---|---|
| 1 | Yuwand Arteta Hydri Wahyu P. | `5053251020` | `YwndGit` | Ketua, UI/UX, halaman publik & konten mitra (`index.html`, `layanan.html`, `aturan.html`, `kontak.html`, `css/style.css`, `js/menu.js`) |
| 2 | Muhammad Rafi Riansjah | `5053251014` | `RafiRiansjah` | Desain Figma, Lacak Cucian, validasi form, SEO dasar, daftar nota & styling pengelola (`lacak.html`, `js/lacak.js`, `js/validasi.js`, `js/daftar-nota.js`, perapian `login.html` & `nota.html`) |
| 3 | Achmad Raffi Darmawan | `5053251047` | `raffidarmawan2` | Setup Firebase, login pengelola, form nota baru, aturan keamanan database, dan kelola harga & promo (`js/firebase.js`, `js/auth.js`, `js/nota.js`, `firestore.rules`, `harga.html`, `js/harga.js`, `js/layanan.js`) |

---

## Fitur Utama

### Sisi Pelanggan (Publik)
- **Beranda (`index.html`):** tagline toko, kotak cepat lacak cucian, ringkasan 4 kelompok layanan, checklist persiapan sebelum ke laundry, lokasi & peta (dimuat saat diklik), serta 3 testimoni asli dari Google Maps.
- **Layanan & Harga (`layanan.html`):** daftar harga lengkap (Kiloan, Express kilat, Paket ospek & almamater, Satuan) dan stiker promo yang mengambil pembaruan dari Firestore (dengan daftar HTML sebagai cadangan).
- **Aturan Laundry (`aturan.html`):** 10 aturan resmi dari papan pengumuman toko.
- **Lacak Cucian (`lacak.html`):** cek status pesanan dengan nomor nota (`0153-6789`) untuk melihat layanan, berat, perkiraan selesai, dan 3 tahap cucian (*Diterima*, *Diproses*, *Siap diambil*) beserta jamnya **tanpa menampilkan nama dan nomor WA pelanggan**.
- **Kontak (`kontak.html`):** tautan WhatsApp (`wa.me/6285607000022`), alamat, jam buka, info pembayaran & antar-jemput gratis, TikTok, dan peta Google Maps.

### Sisi Pengelola (Wajib Login)
- **Login Pengelola (`login.html`):** autentikasi email & kata sandi menggunakan Firebase Authentication.
- **Nota Baru & Kirim WA (`nota.html`):** input nomor nota kertas (`0–3000`) dilengkapi saran nomor otomatis dari nota terakhir (`+1`, kembali ke `0` setelah `3000`) lalu otomatis digabung 4 digit akhir nomor WA (contoh `0153-6789`), pilihan layanan dari Firestore, hitung total otomatis (bisa disesuaikan), anti-duplikat nomor nota, serta tombol **Kirim nota via WA**.
- **Cari Nota & Ubah Status (`nota.html#daftar`):** daftar nota real-time (`onSnapshot`), kotak cari nomor/nama, filter status, tombol **Detail** (total, No. WA, tanggal, catatan, jam tahap, tombol kirim WA), pembaruan status ke koleksi `nota` & `status` sekaligus lewat `writeBatch`, serta tombol **Hapus** (menghapus kedua koleksi dengan konfirmasi).
- **Harga & Promo (`harga.html`):** mengubah tarif layanan, keterangan, status tampil/sembunyi layanan, dan teks/status stiker promo.

---

## Teknologi & Struktur Folder

- **Frontend:** HTML5, CSS3, JavaScript ES Modules (tanpa framework)
- **Backend & Database:** Firebase Authentication + Cloud Firestore (SDK `11.10.0`)
- **Hosting:** GitHub Pages (otomatis dari branch `main`)

```text
laundry-campus.github.io/
├── index.html          # Beranda
├── layanan.html        # Daftar layanan & harga
├── aturan.html         # Aturan laundry
├── lacak.html          # Halaman lacak status cucian (pelanggan)
├── kontak.html         # Kontak, jam buka, dan peta
├── login.html          # Login pengelola
├── nota.html           # Buat nota baru & daftar nota / ubah status (pengelola)
├── harga.html          # Kelola harga & promo (pengelola)
├── css/
│   └── style.css       # Gaya utama desain "nota kasir" (mobile-first, 360px & desktop)
├── js/
│   ├── firebase.js     # Inisialisasi Firebase (db dan auth)
│   ├── menu.js         # Menu navigasi mobile & muat peta saat diklik
│   ├── validasi.js     # Validasi nomor nota, nomor WA, dan berat
│   ├── lacak.js        # Ambil status pesanan dari koleksi "status"
│   ├── auth.js         # Login, logout, dan cek sesi pengelola
│   ├── nota.js         # Simpan nota baru & buat pesan WhatsApp
│   ├── daftar-nota.js  # Tampilkan daftar nota, filter, detail, dan ubah status
│   ├── harga.js        # Kelola harga layanan dan promo (pengelola)
│   └── layanan.js      # Muat harga & promo terbaru ke layanan.html
├── img/                # Logo toko, favicon, dan gambar Open Graph
├── firestore.rules     # Aturan keamanan database Cloud Firestore
├── PROSES.md           # Catatan proses, keputusan desain, dan kendala pengembangan
├── AI-LOG.md           # Catatan penggunaan AI selama proyek
└── README.md           # Dokumentasi repositori
```

---

## Susunan Koleksi Firestore & Keamanan

Aturan akses disimpan di [firestore.rules](firestore.rules):
- **`nota/{nomorNota}`:** data lengkap pesanan termasuk nama dan nomor WA. Hanya dapat dibaca dan ditulis oleh UID pengelola terdaftar (`isPengelola()`).
- **`status/{nomorNota}`:** data publik tanpa nama dan nomor WA. Pengunjung hanya diizinkan `get` satu dokumen jika mengetahui nomor notanya (tidak bisa `list`), sedangkan tulis hanya untuk `isPengelola()`.
- **`layanan/{idLayanan}` & `pengaturan/promo`:** dapat dibaca publik, hanya dapat diubah oleh `isPengelola()`.

---

## Cara Menjalankan di Lokal

Karena JavaScript menggunakan ES Modules (`import`/`export`), jalankan lewat server lokal (misalnya ekstensi **Live Server** di VS Code), bukan membuka file `.html` langsung dari `file://`:

1. Clone repositori ini.
2. Buka folder proyek di VS Code.
3. Klik kanan `index.html` → **Open with Live Server** (atau tombol **Go Live**).

> **Alur kerja Git:** branch `main` dilindungi (wajib lewat Pull Request + 1 approval). Setiap perubahan dikerjakan di branch terpisah sebelum digabungkan ke `main`.
