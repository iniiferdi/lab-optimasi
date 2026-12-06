'use strict';

const crypto = require('node:crypto');
const zlib = require('node:zlib');

const COMPRESSIBLE = /^(text\/|application\/json|image\/svg\+xml)/;
const MIN_COMPRESS_BYTES = 256;

/**
 * Representasi satu respons: isi, tipe konten, ETag, dan varian terkompresi
 * (brotli/gzip) yang dibuat sekali lalu disimpan di memori.
 */
class Resource {
  constructor(content, contentType) {
    this.body = Buffer.isBuffer(content) ? content : Buffer.from(content);
    this.contentType = contentType;
    this.etag = `"${crypto.createHash('sha1').update(this.body).digest('base64url')}"`;
    this.compressible = COMPRESSIBLE.test(contentType) && this.body.length >= MIN_COMPRESS_BYTES;
    this.variants = new Map();
  }

  /** Mengembalikan { body, encoding } sesuai kemampuan klien. */
  encode(acceptEncoding = '') {
    if (!this.compressible) return { body: this.body, encoding: null };

    const encoding = negotiateEncoding(acceptEncoding);
    if (!encoding) return { body: this.body, encoding: null };

    if (!this.variants.has(encoding)) {
      const compressed =
        encoding === 'br'
          ? zlib.brotliCompressSync(this.body, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 } })
          : zlib.gzipSync(this.body, { level: 9 });
      this.variants.set(encoding, compressed);
    }
    return { body: this.variants.get(encoding), encoding };
  }
}

function negotiateEncoding(acceptEncoding) {
  const accepted = acceptEncoding.split(',').map((part) => part.trim().split(';')[0]);
  if (accepted.includes('br')) return 'br';
  if (accepted.includes('gzip')) return 'gzip';
  return null;
}

module.exports = { Resource };
