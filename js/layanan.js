// Mengisi daftar harga dan stiker promo di layanan.html dari Firestore,
// supaya harga yang diubah Bu Dina di harga.html langsung tampil di sini.
// Kalau Firestore gagal dimuat, daftar yang tertulis di layanan.html tetap tampil (cadangan).

import { db } from "./firebase.js";
import {
  collection, doc, getDoc, getDocs, orderBy, query,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");

// Teks harga sama seperti di poster: "Rp7.000/kg", "Rp15.000", "Rp45.000–55.000"
function teksHarga(l) {
  let teks = rupiah(l.harga);
  if (l.hargaSampai) teks += "–" + l.hargaSampai.toLocaleString("id-ID");
  if (l.satuan === "kg") teks += "/kg";
  return teks;
}

// Kategori di Firestore ditulis bebas (misal "Express kilat" atau "kilat"),
// jadi dicocokkan ke 4 daftar di layanan.html: kiloan, kilat, paket, satuan
function kunciKategori(kategori) {
  const k = (kategori || "").toLowerCase();
  if (k.includes("kilat") || k.includes("express")) return "kilat";
  if (k.includes("paket") || k.includes("ospek")) return "paket";
  if (k.includes("kiloan")) return "kiloan";
  if (k.includes("satuan")) return "satuan";
  return k;
}

// Satu baris layanan. textContent dipakai (bukan innerHTML) supaya teks dari database
// tidak dijalankan sebagai HTML
function buatBaris(l, ul) {
  const li = document.createElement("li");
  const nama = document.createElement("span");
  const harga = document.createElement("span");
  nama.textContent = l.nama;
  harga.className = "harga";
  harga.textContent = teksHarga(l);

  if (ul.classList.contains("daftar-harga")) {
    // Daftar satuan: <li><span>nama</span> <span class="harga">...</span></li>
    li.append(nama, " ", harga);
  } else {
    // Daftar lain: <p class="layanan-nama"> + keterangan kecil (opsional) di bawahnya
    const p = document.createElement("p");
    p.className = "layanan-nama";
    p.append(nama, " ", harga);
    li.append(p);
    if (l.keterangan) {
      const ket = document.createElement("p");
      ket.className = "mono";
      ket.textContent = l.keterangan;
      li.append(ket);
    }
  }
  return li;
}

async function muatDaftarHarga() {
  const snap = await getDocs(query(collection(db, "layanan"), orderBy("urutan")));
  if (snap.empty) return; // database belum diisi: biarkan daftar cadangan di HTML

  const daftar = snap.docs.map((d) => d.data()).filter((l) => l.aktif === true);

  document.querySelectorAll("ul[data-kategori]").forEach((ul) => {
    const isi = daftar.filter((l) => kunciKategori(l.kategori) === ul.dataset.kategori);
    ul.innerHTML = ""; // kosongkan daftar cadangan, ganti dengan data terbaru
    if (isi.length === 0) {
      const li = document.createElement("li");
      li.textContent = "Sementara tidak tersedia.";
      ul.append(li);
      return;
    }
    isi.forEach((l) => ul.append(buatBaris(l, ul)));
  });
}

// Promo disimpan di satu dokumen: pengaturan/promo { judul, teks, aktif }
async function muatPromo() {
  const snap = await getDoc(doc(db, "pengaturan", "promo"));
  if (!snap.exists()) return; // belum pernah diatur: pakai promo cadangan di HTML

  const promo = snap.data();
  if (promo.aktif !== true) {
    document.getElementById("promo").hidden = true; // promo dimatikan Bu Dina
    return;
  }
  document.getElementById("promo-judul").textContent = promo.judul;
  document.getElementById("promo-teks").textContent = promo.teks;
}

// Dua-duanya jalan sendiri-sendiri: kalau satu gagal, yang lain tetap diisi
muatDaftarHarga().catch((err) => console.error("Gagal memuat daftar harga:", err));
muatPromo().catch((err) => console.error("Gagal memuat promo:", err));