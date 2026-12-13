import { db } from "./firebase.js";
import { wajibLogin } from "./auth.js";
import {
    collection, doc, onSnapshot, orderBy, query, serverTimestamp, writeBatch,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const isiDaftar = document.getElementById("isi-daftar-nota");
const pesanDaftar = document.getElementById("pesan-daftar");

const URUTAN = ["Diterima", "Diproses", "Siap diambil"];
const KUNCI_TAHAP = { "Diterima": "diterima", "Diproses": "diproses", "Siap diambil": "siapDiambil" };
const KELAS_STEMPEL = { "Diterima": "stempel-diterima", "Diproses": "stempel-diproses", "Siap diambil": "stempel-siap" };

let semuaNota = [];
let filterStatus = "Semua";
const terbuka = new Set();

// Kotak cari
const kotakCari = document.createElement("input");
kotakCari.type = "search";
kotakCari.id = "cari-nota";
kotakCari.placeholder = "Contoh: 0153-6789 atau nama";
kotakCari.autocomplete = "off";

const grupCari = document.createElement("div");
grupCari.className = "form-group";
grupCari.innerHTML = '<label for="cari-nota">Cari nomor nota atau nama</label>';
grupCari.append(kotakCari);
isiDaftar.before(grupCari);

kotakCari.addEventListener("input", gambarDaftar);

// Tombol filter status
const barisFilter = document.createElement("div");
barisFilter.className = "filter-status";

["Semua", ...URUTAN].forEach((nama) => {
    const tombolFilter = document.createElement("button");
    tombolFilter.type = "button";
    tombolFilter.dataset.status = nama;
    tombolFilter.textContent = nama;
    tombolFilter.addEventListener("click", () => {
        filterStatus = nama;
        tandaiFilterAktif();
        gambarDaftar();
    });
    barisFilter.append(tombolFilter);
});
isiDaftar.before(barisFilter);

function tandaiFilterAktif() {
    barisFilter.querySelectorAll("button").forEach((b) => {
        b.className = b.dataset.status === filterStatus ? "btn" : "btn btn-kedua";
    });
}
tandaiFilterAktif();

wajibLogin(() => tampilkanDaftar());

function tampilkanDaftar() {
    const q = query(collection(db, "nota"), orderBy("tanggalMasuk", "desc"));
    onSnapshot(
        q,
        (snap) => {
            semuaNota = snap.docs.map((d) => ({ id: d.id, data: d.data() }));
            gambarDaftar();
        },
        (err) => {
            console.error(err);
            pesanDaftar.textContent = "Gagal memuat daftar nota. Cek Console (F12).";
        }
    );
}

function gambarDaftar() {
    const kata = kotakCari.value.trim().toLowerCase();
    const tampil = semuaNota.filter(({ id, data }) => {
        const cocokStatus = filterStatus === "Semua" || data.status === filterStatus;
        const cocokKata = !kata ||
            id.toLowerCase().includes(kata) ||
            (data.namaPelanggan || "").toLowerCase().includes(kata);
        return cocokStatus && cocokKata;
    });

    isiDaftar.replaceChildren(...tampil.map(({ id, data }) => buatItem(id, data)));

    if (semuaNota.length === 0) pesanDaftar.textContent = "Belum ada nota.";
    else if (tampil.length === 0) pesanDaftar.textContent = "Tidak ada nota yang cocok.";
    else pesanDaftar.textContent = "";
}

// Memakai textContent (bukan innerHTML) supaya isi dari pengguna tidak dijalankan sebagai HTML
function buatItem(nomorNota, n) {
    const item = document.createElement("article");

    const judul = document.createElement("p");
    judul.className = "label";
    judul.textContent = nomorNota;

    const rincian = document.createElement("p");
    const berat = n.beratKg ? " (" + n.beratKg + " kg)" : "";
    rincian.textContent = (n.namaPelanggan || "-") + " · " + (n.jenisLayanan || "-") + berat;

    const stempel = document.createElement("span");
    stempel.className = "stempel " + (KELAS_STEMPEL[n.status] || "");
    stempel.textContent = n.status || "-";

    item.append(judul, rincian, stempel);

    const berikutnya = URUTAN[URUTAN.indexOf(n.status) + 1];
    if (berikutnya && URUTAN.includes(n.status)) {
        const tombol = document.createElement("button");
        tombol.type = "button";
        tombol.className = "btn btn-kedua";
        tombol.textContent = "Tandai " + berikutnya;
        tombol.addEventListener("click", () => ubahStatus(nomorNota, berikutnya, tombol));
        item.append(" ", tombol);
    }

    const detail = buatDetail(nomorNota, n);
    const tombolDetail = document.createElement("button");
    tombolDetail.type = "button";
    tombolDetail.className = "btn btn-kedua";
    tombolDetail.textContent = terbuka.has(nomorNota) ? "Tutup" : "Detail";
    tombolDetail.addEventListener("click", () => {
        const dibuka = detail.hidden;
        detail.hidden = !dibuka;
        if (dibuka) terbuka.add(nomorNota);
        else terbuka.delete(nomorNota);
        tombolDetail.textContent = dibuka ? "Tutup" : "Detail";
    });
    item.append(" ", tombolDetail);

    const tombolHapus = document.createElement("button");
    tombolHapus.type = "button";
    tombolHapus.className = "btn btn-kedua";
    tombolHapus.style.color = "var(--merah)";
    tombolHapus.textContent = "Hapus";
    tombolHapus.addEventListener("click", () => hapusNota(nomorNota, tombolHapus));
    item.append(" ", tombolHapus, detail);
    const garis = document.createElement("hr");
    garis.className = "garis-putus";
    item.append(garis);
    return item;
}

function buatDetail(nomorNota, n) {
    const kotak = document.createElement("ul");
    kotak.className = "daftar-harga";
    kotak.hidden = !terbuka.has(nomorNota);

    const tahap = n.waktuTahap || {};
    kotak.append(
        buatBaris("Total", rupiah(n.totalHarga)),
        buatBaris("No. WA", n.nomorWA || "-"),
        buatBaris("Tanggal masuk", formatTanggal(n.tanggalMasuk)),
        buatBaris("Perkiraan selesai", formatTanggal(n.perkiraanSelesai))
    );
    if (n.catatan) kotak.append(buatBaris("Catatan", n.catatan));
    kotak.append(
        buatBaris("Diterima", formatWaktu(tahap.diterima)),
        buatBaris("Diproses", formatWaktu(tahap.diproses)),
        buatBaris("Siap diambil", formatWaktu(tahap.siapDiambil))
    );

    if (n.nomorWA) {
        const wa = document.createElement("a");
        wa.className = "btn btn-wa";
        wa.href = linkWA(nomorNota, n);
        wa.target = "_blank";
        wa.rel = "noopener";
        wa.textContent = "Kirim WA";
        const li = document.createElement("li");
        li.append(wa);
        kotak.append(li);
    }
    return kotak;
}

function buatBaris(label, nilai) {
    const li = document.createElement("li");
    const kiri = document.createElement("span");
    kiri.textContent = label;
    const kanan = document.createElement("span");
    kanan.className = "harga";
    kanan.textContent = nilai;
    li.append(kiri, " ", kanan);
    return li;
}

// 0812... diubah jadi 62812... untuk link wa.me
function linkWA(nomorNota, n) {
    let angka = String(n.nomorWA || "").replace(/\D/g, "");
    if (angka.startsWith("0")) angka = "62" + angka.slice(1);
    const teks =
        "Halo " + (n.namaPelanggan || "") + ", cucianmu di Laundry Campus (nota " + nomorNota + ") berstatus: " + (n.status || "-") + ".\n" +
        "Cek status cucian: https://laundry-campus.github.io/lacak.html?nota=" + nomorNota;
    return "https://wa.me/" + angka + "?text=" + encodeURIComponent(teks);
}

const rupiah = (n) => "Rp" + Number(n || 0).toLocaleString("id-ID");

// Waktu dari Firestore bisa null sebentar, jadi dicek dulu
function formatTanggal(tanggal) {
    return tanggal
        ? tanggal.toDate().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })
        : "-";
}

function formatWaktu(waktu) {
    return waktu
        ? waktu.toDate().toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
        : "belum";
}

async function ubahStatus(nomorNota, statusBaru, tombol) {
    tombol.disabled = true;
    pesanDaftar.textContent = "";

    const kunci = "waktuTahap." + KUNCI_TAHAP[statusBaru];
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
        await batch.commit();
    } catch (err) {
        console.error(err);
        pesanDaftar.textContent = "Gagal mengubah status nota " + nomorNota + ". Cek Console (F12).";
        tombol.disabled = false;
    }
}

// Hapus nota dan status sekaligus, supaya halaman Lacak tidak menampilkan data lama
async function hapusNota(nomorNota, tombol) {
    if (!confirm("Hapus nota " + nomorNota + "? Data tidak bisa dikembalikan.")) return;

    tombol.disabled = true;
    pesanDaftar.textContent = "";

    const batch = writeBatch(db);
    batch.delete(doc(db, "nota", nomorNota));
    batch.delete(doc(db, "status", nomorNota));

    try {
        await batch.commit();
        terbuka.delete(nomorNota);
        // Daftar otomatis diperbarui oleh onSnapshot
    } catch (err) {
        console.error(err);
        pesanDaftar.textContent = "Gagal menghapus nota " + nomorNota + ". Cek Console (F12).";
        tombol.disabled = false;
    }
}