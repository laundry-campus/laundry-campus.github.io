import { db } from "./firebase.js";
import { wajibLogin, logout } from "./auth.js";
import {
  collection, doc, getDocs, limit, orderBy, query,
  runTransaction, serverTimestamp, Timestamp,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const form = document.getElementById("form-nota");
const pilihLayanan = form.jenisLayanan;
const elInfoMinimal = document.getElementById("info-minimal");
const elHasil = document.getElementById("hasil-nota");
const btnSimpan = document.getElementById("btn-simpan");
const btnWA = document.getElementById("btn-wa");
const elSaranNomor = document.getElementById("saran-nomor");

let daftarLayanan = [];

wajibLogin(() => {
  muatLayanan();
  saranNomorNota();
});
document.getElementById("btn-logout").addEventListener("click", logout);

const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");

// ---------- Dropdown layanan dari koleksi "layanan" ----------
async function muatLayanan() {
  try {
    const snap = await getDocs(query(collection(db, "layanan"), orderBy("urutan")));
    daftarLayanan = snap.docs
      .map((d) => d.data())
      .filter((l) => l.aktif === true);         // yang nonaktif disembunyikan
  } catch (err) {
    // Koneksi putus / Firestore error: jangan biarkan dropdown nyangkut di "Memuat layanan..."
    console.error(err);
    pilihLayanan.innerHTML = '<option value="">Gagal memuat layanan</option>';
    elHasil.textContent = " Daftar layanan gagal dimuat. Cek internet lalu muat ulang halaman.";
    return;
  }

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

// ---------- Nomor nota: nomor nota kertas + 4 digit akhir No. WA ----------
// Contoh: nota kertas 153, WA 081234566789 -> "0153-6789"
function buatNomorNota(nomorKertas, hp) {
  const empatAkhir = hp.replace(/\D/g, "").slice(-4);
  return `${String(Number(nomorKertas)).padStart(4, "0")}-${empatAkhir}`;
}

// ---------- Rekomendasi nomor nota: nota terakhir + 1 ----------
// Diambil dari nota yang paling baru masuk. Tetap bisa diubah kalau beda dengan nota kertas.
async function saranNomorNota() {
  try {
    const snap = await getDocs(query(collection(db, "nota"), orderBy("tanggalMasuk", "desc"), limit(1)));
    if (snap.empty) {
      elSaranNomor.textContent = "Belum ada nota tersimpan.";
      return;
    }
    const terakhir = snap.docs[0].id;                  // contoh "0153-6789"
    let saran = Number(terakhir.split("-")[0]) + 1;    // 153 + 1 = 154
    if (saran > 3000) saran = 0;                       // buku nota kertas mulai lagi dari 0
    if (!form.nomorNota.value) form.nomorNota.value = saran;
    elSaranNomor.textContent = `Saran: ${saran} (nota terakhir ${terakhir}). Samakan dengan nomor di nota kertas.`;
  } catch (err) {
    console.error(err);
    elSaranNomor.textContent = "";
  }
}

async function simpanNota(nomorNota, data) {
  const notaRef = doc(db, "nota", nomorNota);

  return runTransaction(db, async (tx) => {
    // Cek dulu: nomor ini sudah pernah dipakai? Kalau iya, batal (jangan timpa nota lama)
    const snap = await tx.get(notaRef);
    if (snap.exists()) throw new Error("NOMOR_DIPAKAI");

    const waktuTahap = { diterima: serverTimestamp() };

    tx.set(notaRef, {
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
    `Tanggal masuk: ${n.tanggalMasukTeks}`,
    `Perkiraan selesai: ${n.perkiraanSelesaiTeks}`,
    "Batas ambil: 06.00-20.00 WIB",
    "",
    `Cek status cucian: https://laundry-campus.github.io/lacak.html?nota=${n.nomorNota}`,
    "Terima kasih.",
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

  const nomorNota = buatNomorNota(form.nomorNota.value, form.nomorWA.value);

  btnSimpan.disabled = true;
  btnWA.style.display = "none";
  elHasil.textContent = "Menyimpan...";
  try {
    await simpanNota(nomorNota, data);
    elHasil.textContent = ` Nota ${nomorNota} tersimpan.`;

    const teks = teksNota({
      ...data,
      nomorNota,
      tanggalMasukTeks: new Date().toLocaleDateString("id-ID", {   // tanggal hari ini
        weekday: "long", day: "numeric", month: "long", year: "numeric",
      }),
      perkiraanSelesaiTeks: tglSelesai.toLocaleDateString("id-ID", {
        weekday: "long", day: "numeric", month: "long", year: "numeric",
      }),
    });
    btnWA.href = `https://wa.me/${nomorWAInternasional(data.nomorWA)}?text=${encodeURIComponent(teks)}`;
    btnWA.style.display = "";

    form.reset();
    form.beratKg.disabled = false;
    elInfoMinimal.textContent = "";
    saranNomorNota();
  } catch (err) {
    console.error(err);
    elHasil.textContent = err.message === "NOMOR_DIPAKAI"
      ? ` Nota ${nomorNota} sudah ada. Cek lagi nomor nota kertasnya.`
      : " Gagal menyimpan nota. Cek Console (F12).";
  } finally {
    btnSimpan.disabled = false;
  }
});