/**
 * Widget statistik (sebelumnya skrip sinkron yang memblokir main thread).
 * Perbaikan: dimuat dengan `defer`, dijalankan saat idle dalam potongan kecil,
 * dan memakai pencarian min/maks O(n) sebagai pengganti pengurutan seluruh data.
 */
(function () {
  'use strict';

  var TOTAL_SAMPLES = 400000;
  var CHUNK_SIZE = 20000;

  var processed = 0;
  var lowest = Infinity;
  var highest = -Infinity;

  function schedule(task) {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(task);
    } else {
      window.setTimeout(task, 0);
    }
  }

  function processChunk() {
    var end = Math.min(processed + CHUNK_SIZE, TOTAL_SAMPLES);
    for (; processed < end; processed += 1) {
      var score = Math.sin(processed) * Math.random();
      if (score < lowest) lowest = score;
      if (score > highest) highest = score;
    }

    if (processed < TOTAL_SAMPLES) {
      schedule(processChunk);
    } else {
      window.__widgetStats = { total: TOTAL_SAMPLES, lowest: lowest, highest: highest };
    }
  }

  window.addEventListener('load', function () {
    schedule(processChunk);
  });
})();
