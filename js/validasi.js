// js/validasi.js - Rafi (#7)
// Fungsi cek isian form. Setiap fungsi mengembalikan teks pesan error,
// atau "" (teks kosong) kalau isiannya benar.
// Saat ini yang dipakai: cekNomorNota (di lacak.js).
// cekNomorWA dan cekBerat disiapkan untuk form nota (nota.html memakai validasi HTML bawaan).

// Format nomor nota: dari awal (^) sampai akhir ($), hanya huruf besar, angka, atau "-",
// panjang 4-30 karakter. Contoh: 0153-6789
const FORMAT_NOTA = /^[A-Z0-9-]{4,30}$/;

export function cekNomorNota(teks) {
    // Rapikan dulu: ?? "" (kalau null/undefined), jadikan teks, buang spasi di ujung, huruf besar
    const nomor = String(teks ?? "").trim().toUpperCase();
    if (nomor === "") return "Nomor nota belum diisi.";
    // .test() = fungsi bawaan regex, hasilnya true (cocok) atau false
    if (!FORMAT_NOTA.test(nomor)) {
    return "Format nomor nota tidak sesuai (contoh: 0153-6789). Cek lagi di pesan WhatsApp-mu.";
    }
    return "";
}

export function cekNomorWA(teks) {
  // Hasil: "0812-3456 7890" -> "081234567890"
  const wa = String(teks ?? "").replace(/[\s-]/g, ""); // buang spasi dan strip
    if (wa === "") return "Nomor WhatsApp belum diisi.";
    // Awalan +62 / 62 / 0, lalu angka 8, lalu 8-11 angka (\d = angka 0-9)
    if (!/^(\+62|62|0)8\d{8,11}$/.test(wa)) {
    return "Nomor WhatsApp tidak valid (contoh: 081234567890).";
    }
    return "";
}

export function cekBerat(angka) {
    // == null menangkap null dan undefined sekaligus
    if (angka === "" || angka == null) return "Berat belum diisi.";
    const berat = Number(angka);
    // Number("abc") = NaN, dan Number.isFinite(NaN) = false, jadi teks ngawur ikut ditolak
    if (!Number.isFinite(berat) || berat <= 0) return "Berat harus berupa angka lebih dari 0.";
  if (berat > 100) return "Berat terlalu besar (maksimal 100 kg)."; // batas 100 kg: sesuaikan dengan mitra
    return "";
}