# KatalogLab - Lab Optimasi Performa Web

Proyek praktikum **Teknologi Sistem Terintegrasi** (Laporan Optimasi).
Aplikasi katalog produk berbasis Node.js **tanpa dependensi** (cukup Node.js >= 18) yang dipakai untuk
mengukur performa **sebelum** dan **sesudah** optimasi.

| Branch | Isi |
|---|---|
| `baseline` | Kondisi awal: sengaja memiliki berbagai masalah performa umum |
| `optimized` | Hasil optimasi (lihat daftar tindakan di README branch tersebut) |

## Menjalankan aplikasi

```bash
git checkout baseline          # atau: git checkout optimized
node server.js                 # http://localhost:3000
```

Variabel lingkungan opsional: `PORT` (default 3000) dan `DB_LATENCY_MS` (latensi simulasi per query, default 15).

Endpoint: `/` (halaman katalog), `/api/products` (JSON), `/healthz`.

## Prasyarat pengujian

- [Node.js](https://nodejs.org) >= 18 dan Google Chrome (untuk Lighthouse)
- [k6](https://k6.io/docs/get-started/installation/)
- Python 3 dengan `matplotlib` (`pip install matplotlib`) untuk membuat tabel dan grafik perbandingan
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

Lalu ulangi dengan `git checkout optimized`, restart server, dan gunakan label `optimized`:

```bash
bash scripts/lighthouse.sh optimized
k6 run --summary-export=reports/k6-optimized.json k6/loadtest.js
```

Folder `reports/` tidak terhapus saat pindah branch jika file hasil belum di-commit. Agar aman, **commit hasil
setiap branch** (`git add reports && git commit`) atau salin foldernya ke tempat lain sebelum `git checkout`.

## Membuat tabel dan grafik perbandingan

Setelah semua file hasil (`lighthouse-*`, `k6-*`) ada di `reports/`:

```bash
python3 scripts/compare.py
```

Keluaran: `reports/comparison.md`, `reports/chart-lighthouse.png`, `reports/chart-k6.png`.

## Struktur proyek

```
server.js            Server HTTP, routing, dan penyajian berkas statis
lib/db.js            Simulasi database dengan latensi per query
lib/render.js        Pembuat HTML halaman katalog
lib/format.js        Format harga dan escape HTML
data/catalog.json    Data produk, kategori, dan ulasan
public/              Aset statis (CSS, JS, gambar)
k6/loadtest.js       Skenario uji beban
scripts/             Skrip Lighthouse dan pembanding hasil
reports/             Keluaran pengujian
```
