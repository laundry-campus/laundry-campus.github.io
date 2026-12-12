
import { db } from "./firebase.js";
import { wajibLogin } from "./auth.js";
import {
collection, doc, onSnapshot, orderBy, query, serverTimestamp, writeBatch,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const isiDaftar = document.getElementById("isi-daftar-nota");
const pesanDaftar = document.getElementById("pesan-daftar");

// Urutan status, kunci jam tiap tahap di waktuTahap (dibaca lacak.js), dan class stempel di style.css
const URUTAN = ["Diterima", "Diproses", "Siap diambil"];
const KUNCI_TAHAP = { "Diterima": "diterima", "Diproses": "diproses", "Siap diambil": "siapDiambil" };
const KELAS_STEMPEL = { "Diterima": "stempel-diterima", "Diproses": "stempel-diproses", "Siap diambil": "stempel-siap" };

wajibLogin(() => tampilkanDaftar());

// onSnapshot: daftar ikut berubah sendiri kalau ada nota baru atau status berubah
function tampilkanDaftar() {
    const q = query(collection(db, "nota"), orderBy("tanggalMasuk", "desc"));
    onSnapshot(
    q,
    (snap) => {
      isiDaftar.replaceChildren(); // kosongkan dulu
        snap.docs.forEach((d) => isiDaftar.append(buatItem(d.id, d.data())));
        pesanDaftar.textContent = snap.empty ? "Belum ada nota." : "";
    },
    (err) => {
        console.error(err);
        pesanDaftar.textContent = "Gagal memuat daftar nota. Cek Console (F12).";
    }
    );
}

// Satu nota = satu blok. Pakai textContent (bukan innerHTML) supaya nama pelanggan
// yang berisi tanda < > tidak dijalankan sebagai HTML.
function buatItem(nomorNota, n) {
    const item = document.createElement("article");

    const judul = document.createElement("p");
    judul.className = "label";
    judul.textContent = "Nota " + nomorNota;

    const rincian = document.createElement("p");
    const berat = n.beratKg ? " (" + n.beratKg + " kg)" : "";
    rincian.textContent = (n.namaPelanggan || "-") + " · " + (n.jenisLayanan || "-") + berat;

    const stempel = document.createElement("span");
    stempel.className = "stempel " + (KELAS_STEMPEL[n.status] || "");
    stempel.textContent = n.status || "-";

    item.append(judul, rincian, stempel);

  // Tombol hanya ada kalau masih ada tahap berikutnya
    const berikutnya = URUTAN[URUTAN.indexOf(n.status) + 1];
    if (berikutnya && URUTAN.includes(n.status)) {
    const tombol = document.createElement("button");
    tombol.type = "button";
    tombol.className = "btn btn-kedua";
    tombol.textContent = "Tandai " + berikutnya;
    tombol.addEventListener("click", () => ubahStatus(nomorNota, berikutnya, tombol));
    item.append(" ", tombol);
    }

    const garis = document.createElement("hr");
    garis.className = "garis-putus";
    item.append(garis);
    return item;
}

async function ubahStatus(nomorNota, statusBaru, tombol) {
    tombol.disabled = true;
    pesanDaftar.textContent = "";

  const kunci = "waktuTahap." + KUNCI_TAHAP[statusBaru]; // isi jam tahap yang baru
    const batch = writeBatch(db);
    batch.update(doc(db, "nota", nomorNota), {
    status: statusBaru,
    [kunci]: serverTimestamp(),
    diperbaruiPada: serverTimestamp(),
    });
    batch.update(doc(db, "status", nomorNota), {
    status: statusBaru,
    [kunci]: serverTimestamp(),
    });

    try {
    await batch.commit(); // setelah berhasil, onSnapshot menggambar ulang daftarnya
    } catch (err) {
    console.error(err);
    pesanDaftar.textContent = "Gagal mengubah status nota " + nomorNota + ". Cek Console (F12).";
    tombol.disabled = false;
    }
}