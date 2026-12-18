// js/lacak.js - Rafi (#6, #7)
// Halaman Lacak Cucian untuk pelanggan (tanpa login). Nomor nota dicek dulu formatnya,
// lalu SATU dokumen diambil dari koleksi "status" (tanpa nama & nomor WA pelanggan).

import { db } from "./firebase.js";
import { cekNomorNota } from "./validasi.js";
// doc = menunjuk alamat satu dokumen, getDoc = mengambilnya sekali (bukan real-time)
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

// Ambil elemen-elemen dari lacak.html
const form = document.getElementById("form-lacak");
const input = document.getElementById("nomor-nota");
const pesanError = document.getElementById("error-nota");
const kartuHasil = document.getElementById("hasil-lacak");
const judulHasil = document.getElementById("judul-hasil");
const detailHasil = document.getElementById("detail-hasil");
const tahapHasil = document.getElementById("tahap-hasil");

// Pintu 1: pelanggan mengetik nomor lalu klik "Lacak cucian"
// Saat form dikirim
form.addEventListener("submit", function (e) {
  // preventDefault: batalkan reload halaman bawaan form, supaya JS yang mengambil alih
  e.preventDefault(); 
  cekDanLacak(input.value);
});

// Pintu 2: dibuka dari form Beranda atau link di pesan WA (lacak.html?nota=0153-6789)
// Kalau datang dari form di Beranda (lacak.html?nota=...), langsung lacak
// URLSearchParams memecah ?nota=... di alamat; get("nota") = null kalau tidak ada
const nomorDariBeranda = new URLSearchParams(window.location.search).get("nota");
if (nomorDariBeranda) {
  input.value = nomorDariBeranda;
  cekDanLacak(nomorDariBeranda);
}

// Cek nomor nota dulu (#7), kalau benar baru cari di Firestore (#6)
function cekDanLacak(nilai) {
  const nomor = nilai.trim().toUpperCase(); // hapus spasi, jadikan huruf besar
  input.value = nomor;

  const pesan = cekNomorNota(nomor); // "" kalau benar, teks error kalau salah
  // Ada teks error -> tampilkan lalu berhenti, jadi nomor yang salah format tidak dikirim ke Firestore
  if (pesan) {
    tampilkanError(pesan);
    return;
  }

  hapusError();
  cariNota(nomor);
}

// Ambil satu dokumen dari koleksi "status" (ID dokumen = nomor nota)
// async + await: menunggu data dari Firestore tanpa membuat halaman macet
async function cariNota(nomor) {
  // Mulai dari keadaan bersih: sembunyikan detail & tahap dari pencarian sebelumnya,
  // supaya data nota lama tidak ikut tampil kalau nota baru tidak ditemukan
  kartuHasil.hidden = false;
  judulHasil.textContent = "Mencari nota...";
  detailHasil.hidden = true;
  tahapHasil.hidden = true;

  // Koleksi "status" boleh dibaca publik hanya per dokumen (allow get di firestore.rules)
  try {
    const hasil = await getDoc(doc(db, "status", nomor));

    // Nota tidak ada bukan error di Firestore, jadi dicek sendiri dengan exists()
    if (!hasil.exists()) {
      judulHasil.textContent = "Nota " + nomor + " tidak ditemukan.";
      return;
    }

    const data = hasil.data();
    judulHasil.textContent = "Nota " + nomor;
    // || "-" = nilai cadangan kalau field kosong, supaya tidak tampil "undefined"
    document.getElementById("isi-status").textContent = data.status || "-";
    document.getElementById("isi-layanan").textContent = data.jenisLayanan || "-";
    // Layanan satuan tidak punya berat (null), jadi tampil "-"
    document.getElementById("isi-berat").textContent = data.beratKg ? data.beratKg + " kg" : "-";
    document.getElementById("isi-selesai").textContent = formatTanggal(data.perkiraanSelesai);
    detailHasil.hidden = false;

    // 3 tahap: isi jam tiap tahap dari waktuTahap, kalau belum sampai tulis "belum"
    // || {} supaya nota tanpa waktuTahap tidak membuat error
    const tahap = data.waktuTahap || {};
    isiJam("jam-diterima", tahap.diterima);
    isiJam("jam-diproses", tahap.diproses);
    isiJam("jam-siapDiambil", tahap.siapDiambil);
    tahapHasil.hidden = false;
  // catch menangkap semua error di dalam try (internet putus, ditolak rules, atau bug kode).
  // Penyebab aslinya bisa dilihat di Console (F12).
  } catch (err) {
    console.error(err);
    judulHasil.textContent = "Gagal memuat data. Coba lagi nanti.";
  }
}

// Tampilkan dan hapus pesan error di bawah kolom input
function tampilkanError(pesan) {
  pesanError.textContent = pesan;
  // Warna merahnya diatur CSS (.form-group .salah), JS cukup menambah class
  input.classList.add("salah");
  kartuHasil.hidden = true;
}

function hapusError() {
  pesanError.textContent = "";
  input.classList.remove("salah");
}

// Tulis jam satu tahap, contoh: "7 Des, 08.15". Kalau tahap belum terjadi: "belum"
function isiJam(id, waktu) {
  document.getElementById(id).textContent = waktu
    ? waktu.toDate().toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    : "belum";
}

// Ubah tanggal dari Firestore (Timestamp) jadi teks, contoh: 6 Desember 2026
function formatTanggal(tanggal) {
  if (!tanggal) return "-";
  return tanggal.toDate().toLocaleDateString("id-ID", {
    day: "numeric", month: "long", year: "numeric"
  });
}