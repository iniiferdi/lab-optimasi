'use strict';

const { formatPrice, escapeHtml } = require('./format');

function renderCard(product) {
  const name = escapeHtml(product.name);
  return `
    <article class="card">
      <img src="/images/${product.image}.jpg" alt="${name}">
      <div class="card__body">
        <span class="card__category">${escapeHtml(product.category.name)}</span>
        <h3 class="card__title">${name}</h3>
        <p class="card__desc">${escapeHtml(product.description)}</p>
        <div class="card__meta">
          <strong>${formatPrice(product.price)}</strong>
          <span class="rating">★ ${product.rating.average} (${product.rating.count})</span>
        </div>
      </div>
    </article>`;
}

function renderPage(catalog) {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>KatalogLab - Perlengkapan Kampus dan Kerja</title>
  <meta name="description" content="Katalog perlengkapan laptop, audio, aksesori, dan jaringan untuk mahasiswa.">
  <link rel="stylesheet" href="/css/legacy.css">
  <link rel="stylesheet" href="/css/styles.css">
  <script src="/js/vendor.js"></script>
  <script src="/js/widgets.js"></script>
</head>
<body>
  <header class="site-header">
    <div class="container site-header__inner">
      <a class="brand" href="/">KatalogLab</a>
      <nav aria-label="Navigasi utama">
        <a href="#produk">Produk</a>
        <a href="#tentang">Tentang</a>
      </nav>
    </div>
  </header>

  <main>
    <section class="hero">
      <img class="hero__img" src="/images/hero.jpg" alt="Ilustrasi perlengkapan kampus">
      <div class="hero__text">
        <h1>Perlengkapan Kampus dan Kerja</h1>
        <p>Pilihan laptop, audio, aksesori, dan jaringan untuk menunjang produktivitas.</p>
      </div>
    </section>

    <section id="produk" class="container">
      <h2>Produk Pilihan</h2>
      <div class="grid">${catalog.map(renderCard).join('')}
      </div>
    </section>

    <section id="tentang" class="container about">
      <h2>Tentang KatalogLab</h2>
      <p>KatalogLab adalah situs contoh untuk praktikum optimasi performa web.</p>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container">&copy; 2026 KatalogLab. Dibuat untuk keperluan praktikum.</div>
  </footer>

  <script src="/js/app.js"></script>
</body>
</html>`;
}

module.exports = { renderPage };
