// js/firebase.js - Radar (#3)
// Satu-satunya tempat koneksi ke Firebase. File lain cukup import dari sini.
//
// TODO (#3, Radar):
// 1. Buat proyek Firebase, aktifkan Firestore dan Authentication (email/password).
// 2. Tempel konfigurasi Firebase di sini, lalu export:  export { db, auth };
// 3. Lengkapi susunan data di bawah, supaya Rafi dan Radar memakai nama yang sama.
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDc4isilBf5NahRo9hR8VcIEFF5e5hJnVU",
  authDomain: "laundry-campus.firebaseapp.com",
  projectId: "laundry-campus",
  storageBucket: "laundry-campus.firebasestorage.app",
  messagingSenderId: "751915286128",
  appId: "1:751915286128:web:a6ffe3c49f6fc63afe7eb5",
  measurementId: "G-BFZ6JX7Z77"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

export { db, auth };
// Susunan data (usulan dari proposal, final ditentukan Radar):
// Susunan data Cloud Firestore — Laundry Campus
//
// 1. nota/{nomorNota}
//    Nota lengkap untuk pemilik dan karyawan yang diberi akses.
//    ID dokumen menggunakan nomor nota unik, acak, dan sulit ditebak.
//
//    nomorNota         : string
//    namaPelanggan     : string
//    nomorWA           : string     (agar angka 0 di depan tetap tersimpan)
//    jenisLayanan      : string
//    beratKg           : number
//    jumlahPotong      : number
//    tarifSaatTransaksi: number     (tarif per kg atau per potong saat nota dibuat)
//    totalHarga        : number     (total dalam rupiah)
//    tanggalMasuk      : timestamp
//    perkiraanSelesai  : timestamp
//    status            : string     (tahap cucian saat ini)
//    waktuTahap        : map        (jam saat cucian mencapai setiap tahap)
//    catatan           : string
//    diperbaruiPada    : timestamp  (waktu terakhir nota diperbarui)
//
// 2. status/{nomorNota}
//    Data untuk halaman Lacak Cucian. ID dokumen sama dengan ID nota.
//    Pelanggan menggunakan nomor nota untuk melihat satu pesanan.
//
//    nomorNota         : string
//    jenisLayanan      : string
//    beratKg           : number
//    status            : string
//    waktuTahap        : map
//    perkiraanSelesai  : timestamp
//
// 3. layanan/{idLayanan}
//    Daftar layanan dan tarif yang berlaku.
//
//    namaLayanan       : string     (contoh: Reguler)
//    tarif             : number     (rupiah per satuan)
//    satuan            : string     (kg atau potong)
//
// 4. pengelola/{uid}
//    ID dokumen menggunakan UID akun dari Firebase Authentication.
//    Kata sandi dikelola oleh Firebase Authentication.
//
//    nama              : string
//    peran             : string     (pemilik atau karyawan)
//    aktif             : boolean
//
// Urutan status dan nama field di dalam waktuTahap:
//   1. Diterima     → diterima
//   2. Diproses     → diproses
//   3. Siap diambil → siapDiambil
//
// Setiap field di dalam waktuTahap bertipe timestamp.
// Saat nota dibuat, status awalnya "Diterima" dan waktuTahap.diterima diisi.
// Saat tahap berubah, perbarui status dan tambahkan waktu tahap baru
// pada dokumen nota dan status agar kedua halaman menampilkan tahap yang sama.
//
// Catatan untuk semua:
// - File yang memakai import harus dimuat dengan <script type="module">.
// - Buka website lewat Live Server (tombol Go Live di VS Code), jangan double-click
//   file HTML, karena import tidak jalan kalau dibuka langsung dari file.
