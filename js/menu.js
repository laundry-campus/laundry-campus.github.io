// js/menu.js - Yuwand (#2)
// Menu navigasi di semua halaman publik.

const tombolMenu = document.querySelector(".menu-toggle");
const menu = document.querySelector(".nav");

// 1. Klik tombol ☰ untuk membuka/menutup menu di layar HP
tombolMenu.addEventListener("click", function () {
  menu.classList.toggle("terbuka");

  // Ganti ikon: ☰ saat tertutup, ✕ saat terbuka
  const sedangTerbuka = menu.classList.contains("terbuka");
  if (sedangTerbuka) {
    tombolMenu.innerHTML = "&#10005;";
    tombolMenu.setAttribute("aria-label", "Tutup menu");
  } else {
    tombolMenu.innerHTML = "&#9776;";
    tombolMenu.setAttribute("aria-label", "Buka menu");
  }
});

// 2. Tandai menu halaman yang sedang dibuka
// Contoh: alamat ".../layanan.html" -> namaHalaman = "layanan.html"
let namaHalaman = window.location.pathname.split("/").pop();
if (namaHalaman === "") {
  namaHalaman = "index.html"; // alamat utama tanpa nama file = Beranda
}

const semuaLink = menu.querySelectorAll("a");
semuaLink.forEach(function (link) {
  if (link.getAttribute("href") === namaHalaman) {
    link.classList.add("aktif");
    link.setAttribute("aria-current", "page"); // memberi tahu pembaca layar
  }
});
