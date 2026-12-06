/**
 * Skrip utama KatalogLab: menampilkan banner promo di bagian atas halaman.
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () {
      var banner = document.createElement('div');
      banner.className = 'promo';
      banner.textContent = 'Promo akhir tahun: gratis ongkir untuk semua produk!';
      document.body.insertBefore(banner, document.body.firstChild);
    }, 400);
  });
})();
