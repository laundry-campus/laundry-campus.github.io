// lacak.js — Halaman Lacak Cucian. Pemegang: Rafi.
// TODO (#6, Rafi): ambil data nota dari Firestore berdasarkan nomor nota, lalu tampilkan statusnya
// TODO (#7, Rafi): pesan error kalau nomor nota kosong atau formatnya salah
//
// Alur singkat:
// 1. Pengunjung menulis nomor nota lalu klik "Lacak cucian"
// 2. Nomor dicek: kosong? formatnya salah? -> tampilkan pesan error
// 3. Kalau benar, ambil dokumen dari koleksi "status" di Firestore
// 4. Tampilkan status cuciannya di kartu hasil
//
// Susunan data mengikuti js/firebase.js (Radar): status/{nomorNota}
// berisi nomorNota, jenisLayanan, beratKg, status, waktuTahap, perkiraanSelesai.
// Koleksi "status" dipakai (bukan "nota") supaya nama dan nomor WA pelanggan tidak terbaca.

import { db } from "./firebase.js";
// Versi di URL ini harus sama dengan versi di js/firebase.js (11.10.0)
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

// Ambil elemen-elemen dari lacak.html
const form = document.getElementById("form-lacak");
const input = document.getElementById("nomor-nota");
const pesanError = document.getElementById("error-nota");
const kartuHasil = document.getElementById("hasil-lacak");
const judulHasil = document.getElementById("judul-hasil");
const detailHasil = document.getElementById("detail-hasil");

// Format nomor nota: huruf, angka, atau "-", panjang 4–30 karakter.
// Nomor nota dibuat acak oleh form nota baru (#4). Sesuaikan kalau formatnya sudah pasti.
const FORMAT_NOTA = /^[A-Za-z0-9-]{4,30}$/;

// Saat form dikirim
form.addEventListener("submit", function (e) {
  e.preventDefault(); // jangan reload halaman
    cekDanLacak(input.value);
});

// Kalau datang dari form di Beranda (lacak.html?nota=...), langsung lacak
const nomorDariBeranda = new URLSearchParams(window.location.search).get("nota");
if (nomorDariBeranda) {
    input.value = nomorDariBeranda;
    cekDanLacak(nomorDariBeranda);
}

// Cek nomor nota dulu (#7), kalau benar baru cari di Firestore (#6)
function cekDanLacak(nilai) {
  const nomor = nilai.trim(); // hapus spasi di depan/belakang (huruf besar/kecil tidak diubah)
    input.value = nomor;

    if (nomor === "") {
    tampilkanError("Nomor nota belum diisi.");
    return;
    }
    if (!FORMAT_NOTA.test(nomor)) {
    tampilkanError("Format nomor nota salah. Cek lagi nomor di nota digitalmu.");
    return;
    }

    hapusError();
    cariNota(nomor);
}

// Ambil satu dokumen dari koleksi "status" (ID dokumen = nomor nota)
async function cariNota(nomor) {
    kartuHasil.hidden = false;
    judulHasil.textContent = "Mencari nota...";
    detailHasil.hidden = true;

    try {
    const hasil = await getDoc(doc(db, "status", nomor));

    if (!hasil.exists()) {
        judulHasil.textContent = "Nota " + nomor + " tidak ditemukan.";
        return;
    }

    const data = hasil.data();
    judulHasil.textContent = "Nota " + nomor;
    document.getElementById("isi-status").textContent = data.status || "-";
    document.getElementById("isi-layanan").textContent = data.jenisLayanan || "-";
    document.getElementById("isi-berat").textContent = data.beratKg ? data.beratKg + " kg" : "-";
    document.getElementById("isi-selesai").textContent = formatTanggal(data.perkiraanSelesai);
    detailHasil.hidden = false;
    } catch (err) {
    console.error(err);
    judulHasil.textContent = "Gagal memuat data. Coba lagi nanti.";
    }
}

// Tampilkan dan hapus pesan error di bawah kolom input
function tampilkanError(pesan) {
    pesanError.textContent = pesan;
    input.classList.add("salah");
    kartuHasil.hidden = true;
}

function hapusError() {
    pesanError.textContent = "";
    input.classList.remove("salah");
}

// Ubah tanggal dari Firestore (Timestamp) jadi teks, contoh: 6 Desember 2026
function formatTanggal(tanggal) {
    if (!tanggal) return "-";
    return tanggal.toDate().toLocaleDateString("id-ID", {
    day: "numeric", month: "long", year: "numeric"
    });
}