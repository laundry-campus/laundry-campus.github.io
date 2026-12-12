// js/validasi.js - Rafi (#7)
// Fungsi cek isian form. Dipakai di lacak.js (Rafi) dan nota.js (Radar).
// Setiap fungsi mengembalikan teks pesan error, atau "" kalau isiannya benar.

// Format nomor nota: huruf besar, angka, atau "-", panjang 4–30 karakter (contoh: 0153-6789)
const FORMAT_NOTA = /^[A-Z0-9-]{4,30}$/;

export function cekNomorNota(teks) {
    const nomor = String(teks ?? "").trim().toUpperCase();
    if (nomor === "") return "Nomor nota belum diisi.";
    if (!FORMAT_NOTA.test(nomor)) {
    return "Format nomor nota tidak sesuai (contoh: 0153-6789). Cek lagi di pesan WhatsApp-mu.";
    }
    return "";
}

export function cekNomorWA(teks) {
  const wa = String(teks ?? "").replace(/[\s-]/g, ""); // buang spasi dan strip
    if (wa === "") return "Nomor WhatsApp belum diisi.";
    if (!/^(\+62|62|0)8\d{8,11}$/.test(wa)) {
    return "Nomor WhatsApp tidak valid (contoh: 081234567890).";
    }
    return "";
}

export function cekBerat(angka) {
    if (angka === "" || angka == null) return "Berat belum diisi.";
    const berat = Number(angka);
    if (!Number.isFinite(berat) || berat <= 0) return "Berat harus berupa angka lebih dari 0.";
  if (berat > 100) return "Berat terlalu besar (maksimal 100 kg)."; // batas 100 kg: sesuaikan dengan mitra
    return "";
}