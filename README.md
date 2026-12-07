# KatalogLab - Lab Optimasi Performa Web (branch `optimized`)

Proyek praktikum **Teknologi Sistem Terintegrasi** (Laporan Optimasi).
Aplikasi katalog produk berbasis Node.js **tanpa dependensi** (cukup Node.js >= 18) yang dipakai untuk
mengukur performa **sebelum** dan **sesudah** optimasi.

| Branch | Isi |
|---|---|
| `baseline` | Kondisi awal: sengaja memiliki berbagai masalah performa umum |
| `optimized` | **Branch ini.** Hasil optimasi dari baseline |

Lihat perubahan lengkap: `git diff baseline..optimized --stat`

## Menjalankan aplikasi

```bash
git checkout optimized
node server.js                 # http://localhost:3000
```

Variabel lingkungan opsional: `PORT` (default 3000) dan `DB_LATENCY_MS` (latensi simulasi per query, default 15).
Endpoint: `/` (halaman katalog), `/api/products` (JSON), `/healthz`.

## Masalah di baseline dan tindakan optimasi

| # | Masalah di `baseline` | Tindakan di `optimized` | Dampak utama |
|---|---|---|---|
| 1 | Gambar JPEG 1600 px (±1 MB per gambar, total ±16 MB) dipakai untuk kartu kecil | Konversi ke WebP 400/800 px (hero 960/1600 px) dengan `srcset` dan `sizes` (`scripts/optimize-images.py`) | Total byte, LCP |
| 2 | Semua gambar dimuat langsung, tanpa dimensi | `loading="lazy"` untuk gambar di luar layar pertama, atribut `width`/`height`, `decoding="async"` | Total byte, CLS |
| 3 | Gambar hero (elemen LCP) tidak diprioritaskan | `<link rel="preload">` dan `fetchpriority="high"` pada hero | LCP |
| 4 | Banner promo disisipkan JavaScript setelah 400 ms sehingga layout bergeser | Banner dirender di server dengan tinggi tetap; skrip `app.js` dihapus | CLS |
| 5 | `vendor.js` (±490 KB) dan `legacy.css` (±190 KB) tidak terpakai, memblokir render | Dihapus | FCP, total byte |
| 6 | CSS tidak diminify | Sumber di `src/css`, di-minify ke `public/css/styles.min.css` (`scripts/build-css.js`) | Ukuran CSS |
| 7 | `widgets.js` sinkron, mengurutkan 400.000 objek di main thread | `defer`, diproses saat idle per potongan 20.000 data, pengurutan diganti pencarian min/maks O(n) | TBT |
| 8 | Respons tanpa kompresi | Brotli/gzip untuk HTML, CSS, JS, JSON (di-cache di memori) | Ukuran transfer |
| 9 | `Cache-Control: no-store` untuk semua respons | Aset ber-versi (`?v=hash`) memakai `max-age=1 tahun, immutable`; HTML/API memakai ETag dan validasi ulang (304) | Kunjungan ulang, beban server |
| 10 | Pola N+1: 1 + 2 x 16 = 33 query berurutan per permintaan (±500 ms) | 1 query batch, hasil render di-cache (TTL 30 detik) dan permintaan serentak berbagi satu pemuatan | TTFB, throughput k6 |

## Prasyarat pengujian

- [Node.js](https://nodejs.org) >= 18 dan Google Chrome (untuk Lighthouse)
- [k6](https://k6.io/docs/get-started/installation/)
- Python 3 dengan `matplotlib` (`pip install matplotlib`) untuk tabel dan grafik perbandingan
- Pengguna Windows: jalankan skrip `.sh` lewat Git Bash atau WSL

## Prosedur pengujian (ulangi untuk setiap branch)

Gunakan mesin, jaringan, dan kondisi yang sama untuk kedua branch. Tutup aplikasi lain yang berat.

```bash
# 1. Pindah branch dan jalankan server (terminal 1)
git checkout baseline
node server.js

# 2. Lighthouse, 3 kali, hasil di reports/ (terminal 2)
bash scripts/lighthouse.sh baseline

# 3. Uji beban k6 (20 virtual user, 70 detik)
k6 run --summary-export=reports/k6-baseline.json k6/loadtest.js
```

Ulangi dengan `git checkout optimized`, restart server, dan gunakan label `optimized`:

```bash
bash scripts/lighthouse.sh optimized
k6 run --summary-export=reports/k6-optimized.json k6/loadtest.js
```

Hasil di `reports/` ikut terbawa saat pindah branch selama belum di-commit (file tak terlacak tidak terhapus).
Setelah semua selesai, commit hasilnya ke branch masing-masing atau cukup ke `optimized`.

## Membuat tabel dan grafik perbandingan

```bash
python3 scripts/compare.py
```

Keluaran: `reports/comparison.md`, `reports/chart-lighthouse.png`, `reports/chart-k6.png`.

## Hasil pengujian

Isi tabel ini dari `reports/comparison.md` setelah pengujian selesai.

| Metrik | Baseline | Optimized | Peningkatan |
|---|---:|---:|---:|
| Lighthouse Performance score | | | |
| LCP (ms) | | | |
| TBT (ms) | | | |
| CLS | | | |
| Total byte weight (KB) | | | |
| k6 halaman p95 (ms) | | | |
| k6 throughput (req/s) | | | |

## Mengubah atau membangun ulang aset

```bash
node scripts/build-css.js                 # minify CSS setelah mengubah src/css/styles.css
git checkout baseline -- public/images    # ambil gambar asli, lalu:
python3 scripts/optimize-images.py        # (butuh: pip install pillow) buat varian WebP
```

## Struktur proyek

```
server.js            Server HTTP: routing, kompresi, ETag, header cache
lib/db.js            Simulasi database (query tunggal dan query batch)
lib/cache.js         Cache TTL anti-stampede
lib/resource.js      Isi respons + ETag + varian brotli/gzip
lib/assets.js        URL aset ber-versi (hash isi berkas)
lib/render.js        Pembuat HTML halaman katalog
lib/format.js        Format harga dan escape HTML
src/css/             Sumber CSS (di-minify ke public/css)
public/              Aset statis (CSS min, JS, gambar WebP)
k6/loadtest.js       Skenario uji beban
scripts/             Lighthouse, pembanding hasil, build CSS, optimasi gambar
reports/             Keluaran pengujian
```
