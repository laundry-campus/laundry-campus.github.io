import { db } from "./firebase.js";
import { wajibLogin, logout } from "./auth.js";
import {
  collection, doc, getDocs, orderBy, query,
  runTransaction, serverTimestamp, Timestamp,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const form = document.getElementById("form-nota");
const pilihLayanan = form.jenisLayanan;
const elInfoMinimal = document.getElementById("info-minimal");
const elHasil = document.getElementById("hasil-nota");
const btnSimpan = document.getElementById("btn-simpan");
const btnWA = document.getElementById("btn-wa");

let daftarLayanan = [];

wajibLogin(() => muatLayanan());
document.getElementById("btn-logout").addEventListener("click", logout);

const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");

// ---------- Dropdown layanan dari koleksi "layanan" ----------
async function muatLayanan() {
  const snap = await getDocs(query(collection(db, "layanan"), orderBy("urutan")));
  daftarLayanan = snap.docs
    .map((d) => d.data())
    .filter((l) => l.aktif === true);           // yang nonaktif disembunyikan

  pilihLayanan.innerHTML = '<option value="">-- Pilih layanan --</option>';

  // kelompokkan per kategori: kiloan, kilat, paket, satuan
  const grup = {};
  daftarLayanan.forEach((l, i) => {
    if (!grup[l.kategori]) {
      grup[l.kategori] = document.createElement("optgroup");
      grup[l.kategori].label = l.kategori;
      pilihLayanan.append(grup[l.kategori]);
    }
    const harga = l.hargaSampai
      ? `${rupiah(l.harga)}–${l.hargaSampai.toLocaleString("id-ID")}`
      : rupiah(l.harga);
    grup[l.kategori].append(new Option(`${l.nama} – ${harga}/${l.satuan}`, i));
  });
}

function layananTerpilih() {
  return daftarLayanan[pilihLayanan.value] ?? null;
}

// ---------- Total otomatis (tetap bisa diedit) ----------
function isiTotalOtomatis() {
  const l = layananTerpilih();
  if (!l) return;

  const kiloan = l.satuan === "kg";
  form.beratKg.required = kiloan;
  form.beratKg.disabled = !kiloan;
  elInfoMinimal.textContent = kiloan && l.minimal ? `Minimal ${l.minimal} kg` : "";

  let jumlah = 1;
  if (kiloan) {
    const berat = Number(form.beratKg.value) || 0;
    jumlah = Math.max(berat, l.minimal || 0);
  }
  form.totalHarga.value = Math.round(l.harga * jumlah);
}
pilihLayanan.addEventListener("change", isiTotalOtomatis);
form.beratKg.addEventListener("input", isiTotalOtomatis);

// ---------- Nomor nota otomatis ----------
function tanggalYMD(t = new Date()) {
  return `${t.getFullYear()}${String(t.getMonth() + 1).padStart(2, "0")}${String(t.getDate()).padStart(2, "0")}`;
}

// Format masih menunggu keputusan Bu Dina: cukup ubah fungsi ini
function buatNomor(ymd, urut) {
  return `LC-${ymd}-${String(urut).padStart(3, "0")}`;
}

async function simpanNota(data) {
  const ymd = tanggalYMD();
  const counterRef = doc(db, "counters", "nota-" + ymd);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(counterRef);
    const urut = (snap.exists() ? snap.data().last : 0) + 1;
    const nomorNota = buatNomor(ymd, urut);
    const waktuTahap = { diterima: serverTimestamp() };

    tx.set(counterRef, { last: urut });

    tx.set(doc(db, "nota", nomorNota), {
      nomorNota,
      ...data,
      tanggalMasuk: serverTimestamp(),
      status: "Diterima",
      waktuTahap,
      diperbaruiPada: serverTimestamp(),
    });

    // versi publik untuk Lacak: tanpa nama & nomor WA
    tx.set(doc(db, "status", nomorNota), {
      nomorNota,
      jenisLayanan: data.jenisLayanan,
      beratKg: data.beratKg,
      status: "Diterima",
      waktuTahap,
      perkiraanSelesai: data.perkiraanSelesai,
    });

    return nomorNota;
  });
}

// ---------- Nota via WA ----------
function nomorWAInternasional(hp) {
  let angka = hp.replace(/\D/g, "");               // buang spasi, -, +
  if (angka.startsWith("0")) angka = "62" + angka.slice(1);
  return angka;                                     // 0812... -> 62812...
}

function teksNota(n) {
  return [
    "*Nota Laundry Campus*",
    `No. nota: ${n.nomorNota}`,
    `Nama: ${n.namaPelanggan}`,
    `Layanan: ${n.jenisLayanan}${n.beratKg ? ` (${n.beratKg} kg)` : ""}`,
    `Total: ${rupiah(n.totalHarga)}`,
    `Perkiraan selesai: ${n.perkiraanSelesaiTeks}`,
    "",
    `Cek status cucian: https://laundry-campus.github.io/lacak.html?nota=${n.nomorNota}`,
    "Terima kasih 🙏",
  ].join("\n");
}

// ---------- Submit ----------
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const l = layananTerpilih();
  const tglSelesai = new Date(form.perkiraanSelesai.value + "T00:00");

  const data = {
    namaPelanggan: form.namaPelanggan.value.trim(),
    nomorWA: form.nomorWA.value.trim(),
    jenisLayanan: l.nama,
    beratKg: l.satuan === "kg" ? Number(form.beratKg.value) : null,
    tarifSaatTransaksi: l.harga,
    totalHarga: Number(form.totalHarga.value),
    perkiraanSelesai: Timestamp.fromDate(tglSelesai),
    catatan: form.catatan.value.trim(),
  };

  btnSimpan.disabled = true;
  btnWA.style.display = "none";
  elHasil.textContent = "Menyimpan...";
  try {
    const nomorNota = await simpanNota(data);
    elHasil.textContent = ` Nota ${nomorNota} tersimpan.`;

    const teks = teksNota({
      ...data,
      nomorNota,
      perkiraanSelesaiTeks: tglSelesai.toLocaleDateString("id-ID", {
        weekday: "long", day: "numeric", month: "long", year: "numeric",
      }),
    });
    btnWA.href = `https://wa.me/${nomorWAInternasional(data.nomorWA)}?text=${encodeURIComponent(teks)}`;
    btnWA.style.display = "";

    form.reset();
    form.beratKg.disabled = false;
    elInfoMinimal.textContent = "";
  } catch (err) {
    console.error(err);
    elHasil.textContent = " Gagal menyimpan nota. Cek Console (F12).";
  } finally {
    btnSimpan.disabled = false;
  }
});