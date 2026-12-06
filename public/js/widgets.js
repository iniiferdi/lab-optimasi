/**
 * Simulasi skrip pihak ketiga (analitik / widget rekomendasi) yang berjalan
 * sinkron di main thread saat halaman dimuat.
 */
(function () {
  'use strict';

  var samples = [];
  for (var i = 0; i < 400000; i += 1) {
    samples.push({ id: i, score: Math.sin(i) * Math.random() });
  }
  samples.sort(function (a, b) {
    return a.score - b.score;
  });

  window.__widgetStats = {
    total: samples.length,
    lowest: samples[0].score,
    highest: samples[samples.length - 1].score,
  };
})();
