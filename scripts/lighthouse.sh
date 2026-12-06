#!/usr/bin/env bash
# Menjalankan Lighthouse beberapa kali untuk satu kondisi (baseline / optimized).
# Pemakaian : bash scripts/lighthouse.sh <label> [url]
# Contoh    : bash scripts/lighthouse.sh baseline
#             RUNS=5 bash scripts/lighthouse.sh optimized http://localhost:3000/
set -euo pipefail

LABEL="${1:?Pemakaian: bash scripts/lighthouse.sh <baseline|optimized> [url]}"
URL="${2:-http://localhost:3000/}"
RUNS="${RUNS:-3}"

mkdir -p reports

for run in $(seq 1 "$RUNS"); do
  echo "Lighthouse ${LABEL}: run ${run}/${RUNS}"
  npx --yes lighthouse "$URL" \
    --only-categories=performance \
    --output=json --output=html \
    --output-path="reports/lighthouse-${LABEL}-${run}" \
    --chrome-flags="--headless=new --no-sandbox" \
    --quiet
done

echo "Selesai. Hasil tersimpan di reports/lighthouse-${LABEL}-*.report.{json,html}"
