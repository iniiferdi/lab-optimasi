'use strict';

const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { getCatalogWithDetails } = require('./lib/db');
const { renderPage } = require('./lib/render');
const { createTtlCache } = require('./lib/cache');
const { Resource } = require('./lib/resource');
const { PUBLIC_DIR } = require('./lib/assets');

const PORT = Number(process.env.PORT) || 3000;
const DATA_TTL_MS = 30 * 1000;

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

// Aset ber-versi (?v=hash) aman di-cache setahun; HTML dan API selalu divalidasi ulang via ETag.
const CACHE_STATIC = 'public, max-age=31536000, immutable';
const CACHE_DYNAMIC = 'public, max-age=0, must-revalidate';

// Satu query batch (bukan N+1), hasil render di-cache dan dipakai bersama oleh semua permintaan.
const getPage = createTtlCache(
  async () => new Resource(renderPage(await getCatalogWithDetails()), MIME_TYPES['.html']),
  DATA_TTL_MS,
);
const getApiProducts = createTtlCache(
  async () => new Resource(JSON.stringify(await getCatalogWithDetails()), MIME_TYPES['.json']),
  DATA_TTL_MS,
);

const staticResources = new Map(); // filePath -> { mtimeMs, resource }

async function getStaticResource(filePath) {
  const stats = await fs.stat(filePath);
  if (!stats.isFile()) throw new Error('Bukan berkas');

  const cached = staticResources.get(filePath);
  if (cached && cached.mtimeMs === stats.mtimeMs) return cached.resource;

  const type = MIME_TYPES[path.extname(filePath)] || 'application/octet-stream';
  const resource = new Resource(await fs.readFile(filePath), type);
  staticResources.set(filePath, { mtimeMs: stats.mtimeMs, resource });
  return resource;
}

function matchesEtag(ifNoneMatch, etag) {
  if (!ifNoneMatch) return false;
  return ifNoneMatch.split(',').some((candidate) => candidate.trim().replace(/^W\//, '') === etag);
}

function sendText(res, statusCode, message) {
  res.writeHead(statusCode, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(message);
}

function sendResource(req, res, resource, cacheControl) {
  const headers = {
    'Content-Type': resource.contentType,
    'Cache-Control': cacheControl,
    ETag: resource.etag,
    Vary: 'Accept-Encoding',
    'X-Content-Type-Options': 'nosniff',
  };

  if (matchesEtag(req.headers['if-none-match'], resource.etag)) {
    res.writeHead(304, headers);
    return res.end();
  }

  const { body, encoding } = resource.encode(req.headers['accept-encoding']);
  if (encoding) headers['Content-Encoding'] = encoding;
  headers['Content-Length'] = body.length;

  res.writeHead(200, headers);
  return res.end(req.method === 'HEAD' ? undefined : body);
}

async function serveStatic(req, res, pathname) {
  const filePath = path.normalize(path.join(PUBLIC_DIR, pathname));
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) return sendText(res, 403, 'Forbidden');

  try {
    return sendResource(req, res, await getStaticResource(filePath), CACHE_STATIC);
  } catch {
    return sendText(res, 404, 'Not Found');
  }
}

async function handleRequest(req, res) {
  const { pathname } = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return sendText(res, 405, 'Method Not Allowed');
  }
  if (pathname === '/healthz') return sendText(res, 200, 'ok');
  if (pathname === '/') return sendResource(req, res, await getPage(), CACHE_DYNAMIC);
  if (pathname === '/api/products') return sendResource(req, res, await getApiProducts(), CACHE_DYNAMIC);
  return serveStatic(req, res, pathname);
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((error) => {
    console.error(error);
    if (!res.headersSent) sendText(res, 500, 'Internal Server Error');
  });
});

server.listen(PORT, () => {
  console.log(`KatalogLab (optimized) berjalan di http://localhost:${PORT}`);
});
