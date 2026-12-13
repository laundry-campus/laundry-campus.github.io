# PROSES — Website Laundry Campus (Nota Digital & Lacak Status Cucian)

**Mata Kuliah:** ER234302 Pemrograman Web  
**Kelas:** M (Semester Gasal 2026/2027)  
**Kelompok:** 3  
**Mitra:** Laundry Campus (Ibu Dina W. K.S.)  
**Lokasi Mitra:** Jl. Keputih Utara No.75B, Keputih, Kec. Sukolilo, Surabaya  
**Website:** https://laundry-campus.github.io  
**Repositori:** https://github.com/laundry-campus/laundry-campus.github.io  

---

## 1. Mitra dan Permasalahan

Laundry Campus adalah UMKM jasa cuci pakaian (kiloan, express kilat, paket ospek & almamater, dan satuan) di sekitar kampus ITS, Keputih, Surabaya yang berdiri sejak 2018 dan melayani sekitar 30–50 pelanggan per hari.

Berdasarkan wawancara awal dengan Ibu Dina (5 November 2026), pencatatan pesanan sebelumnya masih memakai nota kertas tulis tangan, sedangkan informasi layanan dan aturan hanya dipasang di poster dan papan pengumuman toko. Kondisi ini menimbulkan tiga masalah utama:

1. **Pelanggan sering menanyakan status cucian lewat WhatsApp**, sehingga karyawan harus mencari nota atau tumpukan cucian secara manual satu per satu.
2. **Cucian berisiko tertukar atau salah ambil** karena banyak nama pelanggan yang sama (misalnya beberapa pelanggan bernama sama dalam sehari) serta nota kertas mudah terlepas dari keranjang.
3. **Pelanggan kerap salah paham soal aturan dan tarif** (barang tertinggal di saku, pakaian dalam/kaus kaki, batas waktu komplain 1×24 jam, dan batas pengambilan 30 hari) karena belum ada media resmi yang mudah dibuka dari HP.

Sebagai solusi, kelompok membangun website profil sekaligus fitur dinamis **Nota Digital**, **Daftar Nota & Ubah Status**, **Lacak Cucian**, serta **Kelola Harga & Promo** menggunakan HTML, CSS, JavaScript (ES Modules), Firebase (Cloud Firestore & Authentication), dan GitHub Pages.

---

## 2. Rancangan Struktur Data

Website memakai **Cloud Firestore** sebagai database dan **Firebase Authentication** (email & kata sandi) untuk login pengelola. Pada implementasi akhir, struktur database terdiri dari empat koleksi utama:

### 2.1 Struktur Koleksi Firestore

| Koleksi | ID Dokumen | Akses (`firestore.rules`) | Field Utama | Fungsi |
|---|---|---|---|---|
| `nota` | `nomorNota` (`0153-6789`) | Baca & tulis hanya `isPengelola()` | `nomorNota`, `namaPelanggan`, `nomorWA`, `jenisLayanan`, `beratKg`, `tarifSaatTransaksi`, `totalHarga`, `tanggalMasuk`, `perkiraanSelesai`, `status`, `waktuTahap`, `catatan`, `diperbaruiPada` | Arsip lengkap pesanan untuk pengelola (memuat data pribadi pelanggan). |
| `status` | `nomorNota` (`0153-6789`) | Publik hanya `allow get`; `list` & `write` hanya `isPengelola()` | `nomorNota`, `jenisLayanan`, `beratKg`, `status`, `waktuTahap`, `perkiraanSelesai` | Data ringkas untuk halaman **Lacak Cucian** tanpa nama dan nomor WA. |
| `layanan` | `idLayanan` | Baca publik (`read`); tulis hanya `isPengelola()` | `nama`, `kategori`, `harga`, `hargaSampai`, `satuan`, `minimal`, `keterangan`, `urutan`, `aktif` | Daftar layanan dan tarif untuk dropdown nota (`nota.html`) dan halaman `layanan.html`. |
| `pengaturan` | `promo` | Baca publik (`read`); tulis hanya `isPengelola()` | `judul`, `teks`, `aktif` | Konten stiker promo yang tampil di halaman `layanan.html`. |

### 2.2 Pemisahan Koleksi `nota` dan `status`

```text
                    CLOUD FIRESTORE
                           |
     +---------------------+---------------------+
     |                     |                     |
nota/{nomorNota}     status/{nomorNota}     layanan / pengaturan
(privat: pengelola)  (publik: hanya get)    (publik: baca saja)
```

Pemisahan koleksi `nota` dan `status` dilakukan agar halaman publik **Lacak Cucian** (`js/lacak.js`) tidak pernah menyentuh koleksi `nota` yang memuat nama pelanggan dan nomor WhatsApp. Selain itu, aturan `allow get: if true` (tanpa `allow list`) memastikan pengunjung hanya bisa membaca satu status pesanan jika mengetahui nomor notanya, bukan melihat daftar seluruh pesanan.

---

## 3. Keputusan Desain dan Alasannya

### 3.1 Format Nomor Nota Kertas + 4 Digit Akhir WA (`0153-6789`)

Pada proposal awal, nomor nota direncanakan acak sepenuhnya, lalu sempat dibuat otomatis harian (`LC-YYYYMMDD-NNN`). Setelah demo awal dan diskusi dengan mitra, Bu Dina tetap memakai nomor nota kertas (`0–3000`) pada kantong cucian sebagai cadangan, tetapi menginginkan pencatatan digital lewat WhatsApp.

Akhirnya disepakati format **`<4 digit nomor nota kertas>-<4 digit akhir No. WA>`** (contoh: `0153-6789`), dilengkapi saran nomor kertas otomatis di form (nota terakhir + 1, kembali ke 0 setelah 3000).

**Alasan:**
1. Mudah dicocokkan langsung dengan nomor nota di kantong cucian (`0153`).
2. Tidak saling menimpa di database saat nomor nota kertas di-reset kembali ke 0.
3. Sulit ditebak pihak luar jika hanya tahu nomor urut cucian.

### 3.2 Penyederhanaan Tahap Status Menjadi 3 Tahap

Dari lima tahap di rancangan awal (*Diterima, Dicuci, Dikeringkan, Disetrika, Siap diambil*), implementasi akhir disederhanakan menjadi **3 tahap** (*Diterima*, *Diproses*, *Siap diambil*) beserta jam tercapainya di `waktuTahap`.

**Alasan:** mengurangi frekuensi karyawan membuka HP saat bekerja mencuci dan menyetrika, sementara pelanggan tetap mendapat informasi paling penting (pesanan masuk, sedang dikerjakan, dan sudah siap diambil).

### 3.3 Pengiriman Nota WhatsApp via Tautan `wa.me`

Pengiriman nota digital ke WhatsApp pelanggan dilakukan melalui tombol **"Kirim nota via WA"** yang membuka aplikasi WhatsApp dengan pesan sudah terisi (nomor nota, nama, layanan, total, tanggal masuk, perkiraan selesai, batas jam ambil `06.00–20.00 WIB`, dan tautan lacak).

**Alasan:** pengiriman pesan otomatis penuh memerlukan API WhatsApp berbayar dan berada di luar ruang lingkup proyek (Proposal bagian D4), sedangkan `wa.me` gratis dan tetap menjaga biaya operasional mitra Rp0.

### 3.4 Pengelolaan Harga & Promo Melalui Halaman Terpisah (`harga.html`)

Fitur tambahan `#10` dipisahkan menjadi `harga.html`, `js/harga.js`, dan `js/layanan.js` alih-alih digabung ke `js/nota.js` maupun disisipkan ke `layanan.html`. Di `layanan.html`, isi daftar harga statis tetap dipertahankan di HTML sebagai cadangan apabila koneksi ke Firestore gagal.

---

## 4. Bug dan Kendala yang Ditemui

### 4.1 Revisi Format Nomor Nota dan Emoji Pesan WA

**Kendala:**  
Kode awal di PR `#15` masih menghasilkan nomor otomatis `LC-YYYYMMDD-NNN` dengan koleksi `counters`, belum memiliki batas nomor kertas `0–3000`, serta emoji di akhir pesan WhatsApp pecah menjadi tanda tanya di beberapa perangkat saat dibuka lewat tautan `wa.me`.

**Penyelesaian:**  
Pada `js/nota.js` dan `nota.html`, logika `counters` dihapus dan diganti fungsi `buatNomorNota()` (nomor kertas `0–3000` + 4 digit akhir No. WA) dengan `runTransaction` untuk menolak nomor ganda. Isi `teksNota()` dilengkapi tanggal masuk serta batas ambil `06.00–20.00 WIB`, dan emoji diganti teks biasa.

**Bukti perubahan:**  
- [Commit `d0292ec` – fix: nomor nota kertas (0-3000) + 4 digit akhir WA](https://github.com/laundry-campus/laundry-campus.github.io/commit/d0292ec823fcbb16a615a702a7d8274106d6405c)  
- [Commit `c706904` – fix: revisi review PR #15 - info WA, try/catch layanan, AI-LOG](https://github.com/laundry-campus/laundry-campus.github.io/commit/c706904211cc3b121e4d607e2817d126e9aef462)

### 4.2 Halaman Lacak Gagal Memuat Data Sebelum Login & Pengamanan Database

**Kendala:**  
Saat diuji dari browser yang belum login pengelola, halaman `lacak.html` menampilkan *"Gagal memuat data. Coba lagi nanti."* karena aturan sementara di Firestore mengunci semua koleksi hanya untuk pengguna yang login.

**Penyelesaian:**  
Aturan akses final ditulis di `firestore.rules` dan dipublikasikan ke Firebase Console: publik hanya diberi izin `allow get: if true` pada `status` (tanpa `allow list`), koleksi `layanan` dan `pengaturan` hanya boleh dibaca publik, dan semua akses tulis maupun baca koleksi `nota` dibatasi lewat fungsi `isPengelola()` yang memeriksa daftar UID pengelola resmi.

**Bukti perubahan:**  
- [Commit `69eef08` (PR #19) – isi firestore.rules dengan isPengelola()](https://github.com/laundry-campus/laundry-campus.github.io/commit/69eef08b9258dcfe6a3a551ec50692f5cc7bffc5)

### 4.3 Kontras Halaman Login & Pembaruan Status Atomik

**Kendala:**  
Pada versi awal PR `#20`, form login ditempatkan di dalam blok biru (`.bagian-biru`) sehingga teks link `.link-tebal` (warna gelap) dan `.pesan-error` (merah) sulit terbaca, serta daftar nota belum menampilkan rincian total harga, nomor WA, dan filter pencarian.

**Penyelesaian:**  
Form di `login.html` dipindahkan ke dalam kartu `.struk` (latar krem terang) yang diposisikan di tengah layar. Halaman `nota.html` ditata ulang menjadi dua tab (*Nota baru* dan *Cari nota*), lalu `js/daftar-nota.js` dilengkapi kotak cari, filter status, tombol **Detail** (berisi total, No. WA, tanggal, catatan, jam tahap, dan tombol **Kirim WA**), serta pembaruan status ke koleksi `nota` dan `status` secara bersamaan menggunakan `writeBatch`.

**Bukti perubahan:**  
- [Commit `d9292d1` (PR #20) – feat: daftar nota, filter, detail, dan perapian halaman pengelola](https://github.com/laundry-campus/laundry-campus.github.io/commit/d9292d16d47b8902d64057a7f24843c382401187)

### 4.4 Tombol Navigasi ke Halaman Harga & Promo Tertinggal Saat Commit Awal `#10`

**Kendala:**  
Pada commit pertama PR `#21` (`c81f438`), halaman `harga.html`, `js/harga.js`, dan `js/layanan.js` sudah ditambahkan, namun file `nota.html` belum ikut ter-commit sehingga pengelola belum memiliki tab tautan menuju halaman kelola harga dari `nota.html`.

**Penyelesaian:**  
Menambahkan tautan tab **Harga & promo** (`href="harga.html"`) dan `flex-wrap: wrap` pada `.tab-nota` di `nota.html` agar tombol tetap rapi di layar ponsel.

**Bukti perubahan:**  
- [Commit `a6c9e87` (PR #21) – fix: tambah tab Harga & promo di nota.html](https://github.com/laundry-campus/laundry-campus.github.io/commit/a6c9e87b85dfbebcc93adce919ce376ccf33c1d5)

---

## 5. Proses Pengembangan

Tahapan pengerjaan proyek secara kronologis:

1. **5 November 2026:** Wawancara kebutuhan langsung bersama Ibu Dina di Laundry Campus dan penandatanganan formulir kesediaan mitra.
2. **16–25 November 2026:** Pengumpulan konten awal dan penyusunan desain UI di Figma (versi HP 360 px dan desktop 1280 px).
3. **26 November – 4 Desember 2026:** Pembuatan struktur repo dengan proteksi branch `main` (`#1`), implementasi halaman publik desain v2 "nota kasir" (`#2`), konfigurasi Firebase (`#3`), dan deploy awal ke GitHub Pages (`#9`).
4. **5–6 Desember 2026:** Pembangunan halaman Lacak Cucian (`#6`), login pengelola & form nota awal (`#4`), serta demo langsung bersama Bu Dina di Laundry Campus (6 Desember 2026).
5. **7–10 Desember 2026:** Pemasukan konten asli dari poster harga dan papan aturan toko beserta testimoni Google Maps dan optimasi peta klik (`#8`, PR `#17`), penyesuaian alur nota digital berbasis nomor nota kertas + 4 digit WA dan konfirmasi persetujuan dari Bu Dina melalui WhatsApp (10 Desember 2026).
6. **11–13 Desember 2026:** Penyempurnaan PR `#15` (`#4`), implementasi `js/validasi.js` dan penyesuaian placeholder Lacak (`#7`, PR `#18`), pengamanan `firestore.rules` (PR `#19`), daftar nota & ubah status (`#5`, PR `#20`), halaman kelola harga & promo (`#10`, PR `#21`), serta tombol hapus nota dan saran nomor nota (PR `#23`).

---

## 6. Validasi dan Rencana Serah Terima

Pengujian internal oleh kelompok telah dilakukan pada versi live (`https://laundry-campus.github.io`) dan Live Server untuk memastikan alur utama berjalan:
- Login pengelola di `login.html` dan proteksi halaman `nota.html` serta `harga.html`.
- Pembuatan nota baru (nomor `0–3000` + 4 digit akhir WA serta saran nomor berikutnya), pencegahan nomor ganda, dan penyusunan pesan WhatsApp.
- Pencarian nota, filter status, detail rincian, pembaruan status (*Diterima → Diproses → Siap diambil*), serta penghapusan nota di `nota` & `status` secara atomik yang langsung sinkron ke halaman Lacak pelanggan tanpa membocorkan nama dan nomor WA.
- Perubahan harga dan promo di `harga.html` yang langsung diperbarui pada `layanan.html` dan dropdown `nota.html`.
- Tampilan responsif pada lebar layar 360 px dan desktop 1280 px.

Uji penerimaan resmi, pengalihan hak akses akun (GitHub & Firebase), penyerahan panduan penggunaan Canva, serta penandatanganan Berita Acara bersama Bu Dina dijadwalkan menyesuaikan kesediaan waktu mitra.
