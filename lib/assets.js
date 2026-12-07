'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const versions = new Map();

/**
 * Menambahkan parameter versi (hash isi berkas) pada URL aset, sehingga aset
 * dapat di-cache browser selama setahun dan otomatis diperbarui saat berubah.
 */
function assetUrl(urlPath) {
  if (!versions.has(urlPath)) {
    const content = fs.readFileSync(path.join(PUBLIC_DIR, urlPath));
    versions.set(urlPath, crypto.createHash('sha1').update(content).digest('hex').slice(0, 10));
  }
  return `${urlPath}?v=${versions.get(urlPath)}`;
}

module.exports = { assetUrl, PUBLIC_DIR };
