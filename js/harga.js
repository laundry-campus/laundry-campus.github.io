// Halaman pengelola untuk mengubah harga layanan dan promo.
// Perubahan disimpan ke Firestore, lalu langsung dipakai oleh layanan.html (js/layanan.js)
// dan dropdown layanan di nota.html (js/nota.js).

import { db } from "./firebase.js";
import { wajibLogin, logout } from "./auth.js";
import {
  collection, doc, getDoc, getDocs, orderBy, query, setDoc, updateDoc,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const formPromo = document.getElementById("form-promo");
const hasilPromo = document.getElementById("hasil-promo");
const hasilLayanan = document.getElementById("hasil-layanan");
const wadahLayanan = document.getElementById("daftar-layanan");
const cetakan = document.getElementById("cetakan-layanan");

// Promo bawaan = isi stiker promo yang sekarang tertulis di layanan.html
const PROMO_AWAL = {
  judul: "Khusus mahasiswa baru",
  teks: "Paket ospek mulai Rp10.000.",
  aktif: true,
};

wajibLogin(() => {
  muatPromo();
  muatLayanan();
});
document.getElementById("btn-logout").addEventListener("click", logout);

// ---------- Promo (dokumen pengaturan/promo) ----------
async function muatPromo() {
  try {
    const snap = await getDoc(doc(db, "pengaturan", "promo"));
    const promo = snap.exists() ? snap.data() : PROMO_AWAL;
    formPromo.judul.value = promo.judul;
    formPromo.teks.value = promo.teks;
    formPromo.aktif.checked = promo.aktif === true;
  } catch (err) {
    console.error(err);
    hasilPromo.textContent = "Promo gagal dimuat. Cek internet lalu muat ulang halaman.";
  }
}

formPromo.addEventListener("submit", async (e) => {
  e.preventDefault();
  const tombol = formPromo.querySelector("button");
  tombol.disabled = true;
  hasilPromo.textContent = "Menyimpan...";
  try {
    // setDoc: membuat dokumen kalau belum ada, menimpa kalau sudah ada
    await setDoc(doc(db, "pengaturan", "promo"), {
      judul: formPromo.judul.value.trim(),
      teks: formPromo.teks.value.trim(),
      aktif: formPromo.aktif.checked,
    });
    hasilPromo.textContent = "Promo tersimpan. Cek di halaman Layanan & Harga.";
  } catch (err) {
    console.error(err);
    hasilPromo.textContent = "Gagal menyimpan promo. Cek Console (F12).";
  } finally {
    tombol.disabled = false;
  }
});

// ---------- Daftar harga (koleksi layanan) ----------
async function muatLayanan() {
  let snap;
  try {
    snap = await getDocs(query(collection(db, "layanan"), orderBy("urutan")));
  } catch (err) {
    console.error(err);
    hasilLayanan.textContent = "Daftar layanan gagal dimuat. Cek internet lalu muat ulang halaman.";
    return;
  }
  hasilLayanan.textContent = "";

  let kategoriSebelumnya = null;
  snap.docs.forEach((d) => {
    const l = d.data();

    // Judul kelompok setiap kali kategori berganti (data sudah urut berdasarkan "urutan")
    if (l.kategori !== kategoriSebelumnya) {
      const judul = document.createElement("h3");
      judul.className = "kelompok-judul";
      judul.textContent = l.kategori;
      wadahLayanan.append(judul);
      kategoriSebelumnya = l.kategori;
    }

    wadahLayanan.append(buatFormLayanan(d.id, l));
  });
}

// Salin <template id="cetakan-layanan">, isi dengan data satu layanan
function buatFormLayanan(id, l) {
  const form = cetakan.content.firstElementChild.cloneNode(true);
  form.querySelector(".nama-layanan").textContent = `${l.nama} (per ${l.satuan})`;
  form.harga.value = l.harga;
  form.hargaSampai.value = l.hargaSampai ?? "";   // null -> kosong
  form.keterangan.value = l.keterangan ?? "";
  form.aktif.checked = l.aktif === true;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    simpanLayanan(id, form);
  });
  return form;
}

async function simpanLayanan(id, form) {
  const hasil = form.querySelector(".hasil-simpan");
  const harga = Number(form.harga.value);
  // Kosong -> null, supaya tidak tampil sebagai harga rentang
  const hargaSampai = form.hargaSampai.value === "" ? null : Number(form.hargaSampai.value);

  if (hargaSampai !== null && hargaSampai <= harga) {
    hasil.textContent = "Harga sampai harus lebih besar dari harga, atau dikosongkan.";
    return;
  }

  const tombol = form.querySelector("button");
  tombol.disabled = true;
  hasil.textContent = "Menyimpan...";
  try {
    // updateDoc: hanya field ini yang diubah; nama, kategori, satuan, urutan tetap
    await updateDoc(doc(db, "layanan", id), {
      harga,
      hargaSampai,
      keterangan: form.keterangan.value.trim(),
      aktif: form.aktif.checked,
    });
    hasil.textContent = "Tersimpan.";
  } catch (err) {
    console.error(err);
    hasil.textContent = "Gagal menyimpan. Cek Console (F12).";
  } finally {
    tombol.disabled = false;
  }
}