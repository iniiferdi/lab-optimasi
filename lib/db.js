'use strict';

/**
 * Simulasi database. Setiap query memiliki latensi jaringan/disk yang dapat diatur
 * lewat variabel lingkungan DB_LATENCY_MS (default 15 ms), sehingga efek
 * pola query (N+1 vs batch) terlihat jelas pada hasil pengujian beban.
 */

const path = require('node:path');

const catalog = require(path.join(__dirname, '..', 'data', 'catalog.json'));
const QUERY_LATENCY_MS = Number(process.env.DB_LATENCY_MS) || 15;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Satu "query": menunggu sebesar latensi lalu mengembalikan hasil. */
async function query(resolver) {
  await sleep(QUERY_LATENCY_MS);
  return resolver();
}

function getAllProducts() {
  return query(() => catalog.products);
}

function getCategory(categoryId) {
  return query(() => catalog.categories.find((c) => c.id === categoryId));
}

function getRatingSummary(productId) {
  return query(() => summarize(catalog.reviews.filter((r) => r.productId === productId)));
}

/** Query tunggal yang menggabungkan produk, kategori, dan ringkasan rating. */
function getCatalogWithDetails() {
  return query(() => {
    const categoriesById = new Map(catalog.categories.map((c) => [c.id, c]));
    const reviewsByProduct = new Map();
    for (const review of catalog.reviews) {
      if (!reviewsByProduct.has(review.productId)) reviewsByProduct.set(review.productId, []);
      reviewsByProduct.get(review.productId).push(review);
    }
    return catalog.products.map((product) => ({
      ...product,
      category: categoriesById.get(product.categoryId),
      rating: summarize(reviewsByProduct.get(product.id) || []),
    }));
  });
}

function summarize(reviews) {
  const count = reviews.length;
  const total = reviews.reduce((sum, r) => sum + r.rating, 0);
  return { count, average: count ? Math.round((total / count) * 10) / 10 : 0 };
}

module.exports = { getAllProducts, getCategory, getRatingSummary, getCatalogWithDetails };
