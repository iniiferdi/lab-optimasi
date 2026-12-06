'use strict';

const { formatPrice, escapeHtml } = require('./format');
const { assetUrl } = require('./assets');

const EAGER_IMAGE_COUNT = 4; // gambar di layar pertama dimuat langsung, sisanya lazy
const PRODUCT_IMAGE = { small: 400, large: 800, width: 400, height: 250 };
const HERO_IMAGE = { small: 960, large: 1600, width: 1600, height: 600 };

function responsiveSet(name, { small, large }) {
  const smallUrl = assetUrl(`/images/${name}-${small}.webp`);
  const largeUrl = assetUrl(`/images/${name}-${large}.webp`);
  return { src: smallUrl, srcset: `${smallUrl} ${small}w, ${largeUrl} ${large}w` };
}

function renderCard(product, index) {
  const name = escapeHtml(product.name);
  const { src, srcset } = responsiveSet(product.image, PRODUCT_IMAGE);
  const loading = index < EAGER_IMAGE_COUNT ? 'eager' : 'lazy';
  return `
    <article class="card">
      <img src="${src}" srcset="${srcset}"
           sizes="(min-width: 1200px) 260px, (min-width: 700px) 33vw, 100vw"
           width="${PRODUCT_IMAGE.width}" height="${PRODUCT_IMAGE.height}"
           loading="${loading}" decoding="async" alt="${name}">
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
  const hero = responsiveSet('hero', HERO_IMAGE);
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>KatalogLab - Perlengkapan Kampus dan Kerja</title>
  <meta name="description" content="Katalog perlengkapan laptop, audio, aksesori, dan jaringan untuk mahasiswa.">
  <link rel="preload" as="image" href="${hero.src}" imagesrcset="${hero.srcset}" imagesizes="100vw" fetchpriority="high">
  <link rel="stylesheet" href="${assetUrl('/css/styles.min.css')}">
  <script src="${assetUrl('/js/widgets.js')}" defer></script>
</head>
<body>
  <div class="promo" role="status">Promo akhir tahun: gratis ongkir untuk semua produk!</div>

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
      <img class="hero__img" src="${hero.src}" srcset="${hero.srcset}" sizes="100vw"
           width="${HERO_IMAGE.width}" height="${HERO_IMAGE.height}"
           fetchpriority="high" decoding="async" alt="Ilustrasi perlengkapan kampus">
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
</body>
</html>`;
}

module.exports = { renderPage };
