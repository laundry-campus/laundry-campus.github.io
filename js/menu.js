// js/menu.js - Yuwand (#2)
// Menu navigasi dan peta di semua halaman publik.
// File ini dipanggil di paling bawah <body>, jadi semua elemen HTML sudah ada saat kode ini jalan.

// querySelector mengambil elemen PERTAMA yang cocok dengan selector CSS.
// const = variabel yang nilainya tidak diganti lagi.
const tombolMenu = document.querySelector(".menu-toggle"); // tombol ☰
const menu = document.querySelector(".nav");              // daftar link menu

// 1. Klik tombol ☰ untuk membuka/menutup menu di layar HP
// addEventListener: jalankan function ini setiap kali tombol diklik
tombolMenu.addEventListener("click", function () {
  // toggle: kalau class "terbuka" belum ada maka ditambah, kalau sudah ada maka dihapus.
  // Yang membuat menu tampil atau tersembunyi adalah CSS .nav.terbuka
  menu.classList.toggle("terbuka");

  // Ganti ikon: ☰ saat tertutup, ✕ saat terbuka
  const sedangTerbuka = menu.classList.contains("terbuka"); // hasilnya true atau false
  if (sedangTerbuka) {
    tombolMenu.innerHTML = "&#10005;";                   // kode HTML untuk simbol ✕
    tombolMenu.setAttribute("aria-label", "Tutup menu"); // teks untuk pembaca layar
  } else {
    tombolMenu.innerHTML = "&#9776;";                    // kode HTML untuk simbol ☰
    tombolMenu.setAttribute("aria-label", "Buka menu");
  }
});

// 2. Tandai menu halaman yang sedang dibuka
// Contoh: alamat ".../layanan.html" -> namaHalaman = "layanan.html"
// split("/") memecah alamat per tanda "/", lalu pop() mengambil bagian paling akhir.
// let = variabel yang nilainya masih bisa diganti (lihat if di bawah).
let namaHalaman = window.location.pathname.split("/").pop();
if (namaHalaman === "") {
  namaHalaman = "index.html"; // alamat utama tanpa nama file = Beranda
}

// querySelectorAll mengambil SEMUA link di menu, lalu forEach mengecek satu per satu
const semuaLink = menu.querySelectorAll("a");
semuaLink.forEach(function (link) {
  if (link.getAttribute("href") === namaHalaman) {
    link.classList.add("aktif");               // CSS .nav a.aktif memberi latar kuning
    link.setAttribute("aria-current", "page"); // memberi tahu pembaca layar
  }
});

// 3. Peta Google Maps baru dimuat setelah tombol "Tampilkan peta" diklik.
// Alamat peta disimpan di atribut data-src pada tombol (lihat index.html dan kontak.html).
const tombolPeta = document.querySelectorAll(".peta-tombol");
tombolPeta.forEach(function (tombol) {
  tombol.addEventListener("click", function () {
    // Buat elemen <iframe> baru lewat JavaScript, lalu isi atributnya
    const peta = document.createElement("iframe");
    peta.setAttribute("src", tombol.getAttribute("data-src"));
    peta.setAttribute("title", "Peta lokasi Laundry Campus");
    peta.setAttribute("referrerpolicy", "no-referrer-when-downgrade");

    // Ganti tombol dengan peta di tempat yang sama
    tombol.replaceWith(peta);
  });
});
