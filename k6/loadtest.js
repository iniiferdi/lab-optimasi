// Skenario beban: pengguna membuka halaman, memanggil API, lalu memuat aset utama.
// Jalankan: k6 run -e BASE_URL=https://baseline.westtamptubing.com --summary-export=reports/k6-baseline.json k6/loadtest.js
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = (__ENV.BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');

export const options = {
  stages: [
    { duration: '15s', target: 20 }, // naik bertahap
    { duration: '45s', target: 20 }, // beban stabil
    { duration: '10s', target: 0 },  // turun
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{name:page}': ['p(95)<1000'],
    'http_req_duration{name:api}': ['p(95)<1000'],
    'http_req_duration{name:static}': ['p(95)<1000'],
  },
};

const MAX_IMAGES = 6; // jumlah gambar yang dimuat per iterasi (meniru gambar di layar pertama)

/** Mengubah path aset menjadi URL valid (mendukung URL absolut, protocol-relative, dan path relatif). */
function resolveUrl(path) {
  if (/^https?:\/\//i.test(path)) return path;
  if (path.startsWith('//')) return `https:${path}`;
  return path.startsWith('/') ? `${BASE_URL}${path}` : `${BASE_URL}/${path}`;
}

/** Mengambil daftar aset (CSS, JS, gambar) dari HTML halaman, sehingga sama untuk semua branch. */
function extractAssets(html) {
  const pick = (pattern) => [...html.matchAll(pattern)].map((match) => match[1]);
  const stylesheets = pick(/<link[^>]+rel=["']stylesheet["'][^>]+href=["']([^"']+)["']/gi);
  const scripts = pick(/<script[^>]+src=["']([^"']+)["']/gi);
  const images = pick(/<img\s[^>]*?\bsrc=["']([^"']+)["']/gi)
    .filter((src) => !src.startsWith('data:'))
    .slice(0, MAX_IMAGES);
  return [...new Set([...stylesheets, ...scripts, ...images])];
}

export default function () {
  const page = http.get(`${BASE_URL}/`, { tags: { name: 'page' } });
  check(page, { 'halaman utama 200': (r) => r.status === 200 });

  const api = http.get(`${BASE_URL}/api/products`, { tags: { name: 'api' } });
  check(api, { 'API produk 200': (r) => r.status === 200 });

  const requests = extractAssets(page.body).map((path) => [
    'GET',
    resolveUrl(path),
    null,
    { tags: { name: 'static' } },
  ]);
  const assets = http.batch(requests);
  check(assets, { 'semua aset 200': (list) => list.every((r) => r.status === 200) });

  sleep(1);
}
