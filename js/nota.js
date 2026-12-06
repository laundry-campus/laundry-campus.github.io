import { auth, db } from "./firebase.js";
import { wajibLogin, logout } from "./auth.js";
import { doc, runTransaction, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

wajibLogin(() => {});
document.getElementById("btn-logout").addEventListener("click", logout);

const form = document.getElementById("form-nota");
const elTotal = document.getElementById("total");
const elHasil = document.getElementById("hasil-nota");
const btnSimpan = document.getElementById("btn-simpan");

const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");

function hitungTotal() {
  const harga = Number(form.layanan.selectedOptions[0].dataset.harga);
  const berat = Number(form.berat.value) || 0;
  return Math.round(harga * berat);
}
form.layanan.addEventListener("change", () => elTotal.textContent = rupiah(hitungTotal()));
form.berat.addEventListener("input", () => elTotal.textContent = rupiah(hitungTotal()));

function tanggalHariIni() {
  const t = new Date();
  return `${t.getFullYear()}${String(t.getMonth() + 1).padStart(2, "0")}${String(t.getDate()).padStart(2, "0")}`;
}

async function simpanNota(data) {
  const ymd = tanggalHariIni();
  const counterRef = doc(db, "counters", "nota-" + ymd);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(counterRef);
    const next = (snap.exists() ? snap.data().last : 0) + 1;
    const nomor = `LC-${ymd}-${String(next).padStart(3, "0")}`;

    tx.set(counterRef, { last: next });
    tx.set(doc(db, "nota", nomor), {
      ...data,
      nomor,
      status: "Diterima",
      dibuatOleh: auth.currentUser.email,
      dibuatPada: serverTimestamp(),
    });
    tx.set(doc(db, "status", nomor), {
      status: "Diterima",
      diperbarui: serverTimestamp(),
    });
    return nomor;
  });
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  btnSimpan.disabled = true;
  elHasil.textContent = "Menyimpan...";
  try {
    const nomor = await simpanNota({
      nama: form.nama.value.trim(),
      hp: form.hp.value.trim(),
      layanan: form.layanan.value,
      berat: Number(form.berat.value),
      total: hitungTotal(),
    });
    elHasil.textContent = ` Nota tersimpan dengan nomor ${nomor}`;
    form.reset();
    elTotal.textContent = "Rp0";
  } catch (err) {
    console.error(err);
    elHasil.textContent = " Gagal menyimpan nota. Cek Console (F12).";
  } finally {
    btnSimpan.disabled = false;
  }
});