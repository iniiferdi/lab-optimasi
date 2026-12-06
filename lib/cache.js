'use strict';

/**
 * Cache TTL untuk hasil async. Permintaan serentak saat cache kosong/kedaluwarsa
 * berbagi satu pemanggilan loader (mencegah cache stampede).
 */
function createTtlCache(loader, ttlMs) {
  let entry = null;
  let inflight = null;

  return async function get() {
    if (entry && entry.expiresAt > Date.now()) return entry.value;
    if (!inflight) {
      inflight = loader()
        .then((value) => {
          entry = { value, expiresAt: Date.now() + ttlMs };
          return value;
        })
        .finally(() => {
          inflight = null;
        });
    }
    return inflight;
  };
}

module.exports = { createTtlCache };
