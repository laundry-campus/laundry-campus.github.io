// js/daftar-nota.js - Rafi (#5)
// Tab "Cari nota" di nota.html: daftar semua nota (real-time), cari & filter,
// detail, ubah status, dan hapus. Hanya untuk pengelola yang sudah login.

import { db } from "./firebase.js";
import { wajibLogin } from "./auth.js";
import {
    collection, doc, onSnapshot, orderBy, query, serverTimestamp, writeBatch,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

// Wadah di nota.html (jangan ganti id-nya tanpa mengubah file ini)
const isiDaftar = document.getElementById("isi-daftar-nota");
const pesanDaftar = document.getElementById("pesan-daftar");

// Urutan tahap cucian. Dipakai untuk tombol filter dan menebak tahap berikutnya.
const URUTAN = ["Diterima", "Diproses", "Siap diambil"];
// Nama status -> nama field di waktuTahap (nama field tidak boleh pakai spasi)
const KUNCI_TAHAP = { "Diterima": "diterima", "Diproses": "diproses", "Siap diambil": "siapDiambil" };
// Nama status -> class warna stempel di style.css
const KELAS_STEMPEL = { "Diterima": "stempel-diterima", "Diproses": "stempel-diproses", "Siap diambil": "stempel-siap" };

// "Ingatan" halaman. Setiap kali salah satunya berubah, gambarDaftar() dipanggil lagi.
let semuaNota = [];
let filterStatus = "Semua";
// Nomor nota yang detailnya sedang dibuka. Perlu dicatat karena daftar digambar ulang
// setiap ada perubahan, supaya detail yang sedang dibaca tidak tertutup sendiri.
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
// Kotak cari & filter dibuat lewat JS dan disisipkan sebelum daftar nota
isiDaftar.before(grupCari);

// Tanpa () : fungsinya diserahkan, dipanggil setiap ketikan (bukan dijalankan sekarang)
kotakCari.addEventListener("input", gambarDaftar);

// Tombol filter status
const barisFilter = document.createElement("div");
barisFilter.className = "filter-status";

// ["Semua", ...URUTAN] = ["Semua", "Diterima", "Diproses", "Siap diambil"]
["Semua", ...URUTAN].forEach((nama) => {
    const tombolFilter = document.createElement("button");
    // type="button" supaya tidak dianggap tombol submit
    tombolFilter.type = "button";
    // data-status: label tersembunyi untuk menandai tombol aktif (lihat tandaiFilterAktif)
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

// Tombol filter yang dipilih kuning (.btn), sisanya krem (.btn-kedua)
function tandaiFilterAktif() {
    barisFilter.querySelectorAll("button").forEach((b) => {
        b.className = b.dataset.status === filterStatus ? "btn" : "btn btn-kedua";
    });
}
tandaiFilterAktif();

// Data baru diambil setelah login dipastikan, karena koleksi "nota" hanya boleh
// dibaca pengelola (firestore.rules). Belum login -> dipindah ke login.html.
wajibLogin(() => tampilkanDaftar());

// onSnapshot = real-time: fungsi (snap) dipanggil pertama kali dan setiap ada perubahan
// di koleksi "nota" (nota baru, status berubah, nota dihapus).
function tampilkanDaftar() {
    const q = query(collection(db, "nota"), orderBy("tanggalMasuk", "desc"));
    onSnapshot(
        q,
        (snap) => {
            semuaNota = snap.docs.map((d) => ({ id: d.id, data: d.data() }));
            gambarDaftar();
        },
        // Hanya menangkap error dari Firestore (ditolak rules / internet putus),
        // bukan error di dalam kode gambarDaftar.
        (err) => {
            console.error(err);
            pesanDaftar.textContent = "Gagal memuat daftar nota. Cek Console (F12).";
        }
    );
}

// Saring nota sesuai filter status DAN kata di kotak cari, lalu gambar ulang semua kartu
function gambarDaftar() {
    const kata = kotakCari.value.trim().toLowerCase();
    const tampil = semuaNota.filter(({ id, data }) => {
        const cocokStatus = filterStatus === "Semua" || data.status === filterStatus;
        // !kata = kotak cari kosong -> semua lolos. Cocok kalau nomor ATAU nama mengandung kata.
        const cocokKata = !kata ||
            id.toLowerCase().includes(kata) ||
            (data.namaPelanggan || "").toLowerCase().includes(kata);
        return cocokStatus && cocokKata;
    });

    // replaceChildren: buang semua kartu lama, pasang kartu baru
    isiDaftar.replaceChildren(...tampil.map(({ id, data }) => buatItem(id, data)));

    // Bedakan "database kosong" dengan "ada nota tapi tidak ada yang cocok"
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
    // Layanan satuan tidak punya berat (null), jadi bagian berat dikosongkan
    const berat = n.beratKg ? " (" + n.beratKg + " kg)" : "";
    rincian.textContent = (n.namaPelanggan || "-") + " · " + (n.jenisLayanan || "-") + berat;

    const stempel = document.createElement("span");
    // Spasi setelah "stempel" penting: memisahkan dua class
    stempel.className = "stempel " + (KELAS_STEMPEL[n.status] || "");
    stempel.textContent = n.status || "-";

    item.append(judul, rincian, stempel);

    // Tahap berikutnya: Diterima(0) -> Diproses(1) -> Siap diambil(2) -> tidak ada (undefined)
    const berikutnya = URUTAN[URUTAN.indexOf(n.status) + 1];
    // includes(...) mencegah status tidak dikenal (indexOf = -1) memunculkan "Tandai Diterima"
    if (berikutnya && URUTAN.includes(n.status)) {
        const tombol = document.createElement("button");
        tombol.type = "button";
        tombol.className = "btn btn-kedua";
        tombol.textContent = "Tandai " + berikutnya;
        // Arrow function: ubahStatus baru jalan saat diklik, dan tiap tombol ingat nota-nya sendiri
        tombol.addEventListener("click", () => ubahStatus(nomorNota, berikutnya, tombol));
        item.append(" ", tombol);
    }

    const detail = buatDetail(nomorNota, n);
    const tombolDetail = document.createElement("button");
    tombolDetail.type = "button";
    tombolDetail.className = "btn btn-kedua";
    // Tulisan tombol disesuaikan dengan catatan terbuka (kartu bisa saja baru dibuat ulang)
    tombolDetail.textContent = terbuka.has(nomorNota) ? "Tutup" : "Detail";
    tombolDetail.addEventListener("click", () => {
        // dibuka = true kalau klik ini membuka (sebelumnya tersembunyi)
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
    // Merah = tanda aksi berbahaya (tidak bisa dibatalkan)
    tombolHapus.style.color = "var(--merah)";
    tombolHapus.textContent = "Hapus";
    tombolHapus.addEventListener("click", () => hapusNota(nomorNota, tombolHapus));
    item.append(" ", tombolHapus, detail);
    // Garis ini disembunyikan oleh CSS di nota.html (setiap nota sudah berbentuk kotak)
    const garis = document.createElement("hr");
    garis.className = "garis-putus";
    item.append(garis);
    return item;
}

// Kotak rincian di bawah kartu. Barisnya berubah-ubah (catatan & tombol WA opsional),
// jadi dibuat lewat JS, bukan ditulis tetap di HTML seperti di lacak.html.
function buatDetail(nomorNota, n) {
    const kotak = document.createElement("ul");
    kotak.className = "daftar-harga";
    // Tetap terbuka kalau sebelumnya sedang dibuka
    kotak.hidden = !terbuka.has(nomorNota);

    // || {} supaya nota tanpa waktuTahap tidak membuat seluruh daftar error
    const tahap = n.waktuTahap || {};
    kotak.append(
        buatBaris("Total", rupiah(n.totalHarga)),
        buatBaris("No. WA", n.nomorWA || "-"),
        buatBaris("Tanggal masuk", formatTanggal(n.tanggalMasuk)),
        buatBaris("Perkiraan selesai", formatTanggal(n.perkiraanSelesai))
    );
    // Baris catatan hanya ditambahkan kalau ada isinya
    if (n.catatan) kotak.append(buatBaris("Catatan", n.catatan));
    kotak.append(
        buatBaris("Diterima", formatWaktu(tahap.diterima)),
        buatBaris("Diproses", formatWaktu(tahap.diproses)),
        buatBaris("Siap diambil", formatWaktu(tahap.siapDiambil))
    );

    // Pakai <a> (bukan <button>) karena tugasnya membuka alamat lain (wa.me)
    if (n.nomorWA) {
        const wa = document.createElement("a");
        wa.className = "btn btn-wa";
        wa.href = linkWA(nomorNota, n);
        wa.target = "_blank";
        // noopener: tab baru tidak diberi akses ke tab pengelola
        wa.rel = "noopener";
        wa.textContent = "Kirim WA";
        // Isi langsung <ul> harus <li>, jadi link dibungkus <li> dulu
        const li = document.createElement("li");
        li.append(wa);
        kotak.append(li);
    }
    return kotak;
}

// Satu baris "label kiri - nilai kanan" (class .daftar-harga, sama dengan halaman Lacak)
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
    // \D = selain angka. "+62 812-3456" -> "628123456"
    let angka = String(n.nomorWA || "").replace(/\D/g, "");
    if (angka.startsWith("0")) angka = "62" + angka.slice(1);
    const teks =
        "Halo " + (n.namaPelanggan || "") + ", cucianmu di Laundry Campus (nota " + nomorNota + ") berstatus: " + (n.status || "-") + ".\n" +
        "Cek status cucian: https://laundry-campus.github.io/lacak.html?nota=" + nomorNota;
    // encodeURIComponent: spasi, enter, ?, = diubah jadi kode aman URL supaya pesan tidak terpotong
    return "https://wa.me/" + angka + "?text=" + encodeURIComponent(teks);
}

// 21000 -> "Rp21.000"
const rupiah = (n) => "Rp" + Number(n || 0).toLocaleString("id-ID");

// Waktu dari Firestore bisa null sebentar, jadi dicek dulu
function formatTanggal(tanggal) {
    return tanggal
        ? tanggal.toDate().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })
        : "-";
}

// Untuk jam tahap: "7 Des, 08.15". Kalau tahap belum terjadi: "belum"
function formatWaktu(waktu) {
    return waktu
        ? waktu.toDate().toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
        : "belum";
}

// Ubah status di "nota" dan "status" sekaligus (writeBatch = semua berhasil atau semua batal),
// supaya halaman pengelola dan halaman Lacak pelanggan selalu sama.
async function ubahStatus(nomorNota, statusBaru, tombol) {
    // Matikan tombol dulu supaya tidak terkirim dua kali kalau diklik berulang
    tombol.disabled = true;
    pesanDaftar.textContent = "";

    // Contoh: "Diproses" -> "waktuTahap.diproses"
    const kunci = "waktuTahap." + KUNCI_TAHAP[statusBaru];
    const batch = writeBatch(db);
    batch.update(doc(db, "nota", nomorNota), {
        status: statusBaru,
        // [kunci] = nama field diambil dari isi variabel kunci.
        // Titik di "waktuTahap.diproses" membuat Firestore hanya mengisi bagian itu,
        // jadi jam tahap sebelumnya (diterima) tidak terhapus.
        [kunci]: serverTimestamp(),
        diperbaruiPada: serverTimestamp(),
    });
    batch.update(doc(db, "status", nomorNota), {
        status: statusBaru,
        [kunci]: serverTimestamp(),
    });

    try {
        // Kalau berhasil tidak perlu apa-apa lagi: onSnapshot menggambar ulang kartu
        // (tombol lama ikut diganti tombol baru yang aktif).
        await batch.commit();
    } catch (err) {
        console.error(err);
        pesanDaftar.textContent = "Gagal mengubah status nota " + nomorNota + ". Cek Console (F12).";
        // Gagal: data tidak berubah, kartu tidak digambar ulang, jadi tombol dihidupkan lagi
        tombol.disabled = false;
    }
}

// Hapus nota dan status sekaligus, supaya halaman Lacak tidak menampilkan data lama
async function hapusNota(nomorNota, tombol) {
    // Batal di kotak konfirmasi -> berhenti, tidak ada yang dihapus
    if (!confirm("Hapus nota " + nomorNota + "? Data tidak bisa dikembalikan.")) return;

    tombol.disabled = true;
    pesanDaftar.textContent = "";

    const batch = writeBatch(db);
    batch.delete(doc(db, "nota", nomorNota));
    batch.delete(doc(db, "status", nomorNota));

    try {
        await batch.commit();
        // Bersihkan catatan detail untuk nota yang sudah tidak ada
        terbuka.delete(nomorNota);
        // Daftar otomatis diperbarui oleh onSnapshot
    } catch (err) {
        console.error(err);
        pesanDaftar.textContent = "Gagal menghapus nota " + nomorNota + ". Cek Console (F12).";
        tombol.disabled = false;
    }
}