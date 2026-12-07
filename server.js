'use strict';

const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { getAllProducts, getCategory, getRatingSummary } = require('./lib/db');
const { renderPage } = require('./lib/render');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

/**
 * Memuat katalog lengkap. Untuk setiap produk, kategori dan rating diambil
 * dengan query terpisah secara berurutan (pola N+1).
 */
async function loadCatalog() {
  const products = await getAllProducts();
  const catalog = [];
  for (const product of products) {
    const category = await getCategory(product.categoryId);
    const rating = await getRatingSummary(product.id);
    catalog.push({ ...product, category, rating });
  }
  return catalog;
}

function send(res, statusCode, headers, body) {
  res.writeHead(statusCode, { 'Cache-Control': 'no-store', ...headers });
  res.end(body);
}

async function serveStatic(pathname, res) {
  const filePath = path.normalize(path.join(PUBLIC_DIR, pathname));
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) {
    return send(res, 403, { 'Content-Type': 'text/plain; charset=utf-8' }, 'Forbidden');
  }
  try {
    const content = await fs.readFile(filePath);
    const type = MIME_TYPES[path.extname(filePath)] || 'application/octet-stream';
    return send(res, 200, { 'Content-Type': type }, content);
  } catch {
    return send(res, 404, { 'Content-Type': 'text/plain; charset=utf-8' }, 'Not Found');
  }
}

async function handleRequest(req, res) {
  const { pathname } = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return send(res, 405, { Allow: 'GET, HEAD' }, 'Method Not Allowed');
  }
  if (pathname === '/healthz') {
    return send(res, 200, { 'Content-Type': 'text/plain; charset=utf-8' }, 'ok');
  }
  if (pathname === '/') {
    const catalog = await loadCatalog();
    return send(res, 200, { 'Content-Type': MIME_TYPES['.html'] }, renderPage(catalog));
  }
  if (pathname === '/api/products') {
    const catalog = await loadCatalog();
    return send(res, 200, { 'Content-Type': MIME_TYPES['.json'] }, JSON.stringify(catalog));
  }
  return serveStatic(pathname, res);
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((error) => {
    console.error(error);
    if (!res.headersSent) send(res, 500, { 'Content-Type': 'text/plain; charset=utf-8' }, 'Internal Server Error');
  });
});

server.listen(PORT, () => {
  console.log(`KatalogLab berjalan di http://localhost:${PORT}`);
});
