#!/usr/bin/env python3
"""Membandingkan hasil baseline vs optimized dan membuat tabel serta grafik.

Masukan (folder reports/):
  lighthouse-<label>-<n>.report.json   keluaran scripts/lighthouse.sh
  k6-<label>.json                      keluaran `k6 run --summary-export`
Keluaran:
  reports/comparison.md, reports/chart-lighthouse.png, reports/chart-k6.png
"""
import glob
import json
import statistics
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

REPORTS = Path(__file__).resolve().parent.parent / "reports"
LABELS = ("baseline", "optimized")
COLORS = {"baseline": "#d9534f", "optimized": "#2e8b57"}


def lighthouse_metrics(label):
    """Median metrik Lighthouse dari semua run untuk satu label."""
    runs = []
    for path in sorted(glob.glob(str(REPORTS / f"lighthouse-{label}-*.report.json"))):
        audits = json.loads(Path(path).read_text())
        data = audits["audits"]
        runs.append({
            "Performance score": audits["categories"]["performance"]["score"] * 100,
            "FCP (ms)": data["first-contentful-paint"]["numericValue"],
            "LCP (ms)": data["largest-contentful-paint"]["numericValue"],
            "TBT (ms)": data["total-blocking-time"]["numericValue"],
            "CLS": data["cumulative-layout-shift"]["numericValue"],
            "Speed Index (ms)": data["speed-index"]["numericValue"],
            "Total byte weight (KB)": data["total-byte-weight"]["numericValue"] / 1024,
        })
    if not runs:
        return None
    return {key: statistics.median(run[key] for run in runs) for key in runs[0]}


def k6_metrics(label):
    """Ringkasan metrik k6 untuk satu label."""
    path = REPORTS / f"k6-{label}.json"
    if not path.exists():
        return None
    metrics = json.loads(path.read_text())["metrics"]

    def val(name, stat):
        item = metrics.get(name)
        if item is None:
            return float("nan")
        return item.get("values", item).get(stat, float("nan"))

    failed = metrics.get("http_req_failed", {})
    failed = failed.get("values", failed)
    return {
        "Halaman / avg (ms)": val("http_req_duration{name:page}", "avg"),
        "Halaman / p95 (ms)": val("http_req_duration{name:page}", "p(95)"),
        "API / avg (ms)": val("http_req_duration{name:api}", "avg"),
        "API / p95 (ms)": val("http_req_duration{name:api}", "p(95)"),
        "Aset statis / p95 (ms)": val("http_req_duration{name:static}", "p(95)"),
        "Throughput (req/s)": val("http_reqs", "rate"),
        "Error rate (%)": failed.get("rate", failed.get("value", float("nan"))) * 100,
        "Data diterima (MB)": val("data_received", "count") / (1024 * 1024),
    }


def improvement(before, after, higher_is_better):
    if before != before or after != after:
        return "n/a"
    if before == after:
        return "0.0%"
    if before == 0:
        return "n/a"
    change = (after - before) / before * 100
    if not higher_is_better:
        change = -change
    return f"{change:+.1f}%"


# Metrik yang semakin besar semakin baik
HIGHER_BETTER = {"Performance score", "Throughput (req/s)"}


def table(title, before, after):
    lines = [f"### {title}", "", "| Metrik | Baseline | Optimized | Peningkatan |", "|---|---:|---:|---:|"]
    for key in before:
        b, a = before[key], after[key]
        lines.append(f"| {key} | {b:,.2f} | {a:,.2f} | {improvement(b, a, key in HIGHER_BETTER)} |")
    return "\n".join(lines) + "\n"


def bar_chart(title, before, after, keys, filename):
    fig, axes = plt.subplots(1, len(keys), figsize=(3.2 * len(keys), 4))
    if len(keys) == 1:
        axes = [axes]
    for ax, key in zip(axes, keys):
        values = [before[key], after[key]]
        bars = ax.bar(LABELS, values, color=[COLORS[l] for l in LABELS])
        ax.set_title(key, fontsize=10)
        ax.bar_label(bars, fmt="%.1f", fontsize=9)
        ax.spines[["top", "right"]].set_visible(False)
    fig.suptitle(title)
    fig.tight_layout()
    fig.savefig(REPORTS / filename, dpi=150)
    plt.close(fig)


def main():
    sections = ["# Perbandingan Baseline vs Optimized", ""]

    lh = {label: lighthouse_metrics(label) for label in LABELS}
    if all(lh.values()):
        sections.append(table("Lighthouse (median dari semua run)", lh["baseline"], lh["optimized"]))
        bar_chart("Lighthouse: sebelum vs sesudah", lh["baseline"], lh["optimized"],
                  ["Performance score", "FCP (ms)", "LCP (ms)", "TBT (ms)"], "chart-lighthouse.png")
    else:
        sections.append("_Data Lighthouse belum lengkap (butuh baseline dan optimized)._\n")

    k6 = {label: k6_metrics(label) for label in LABELS}
    if all(k6.values()):
        sections.append(table("k6 (beban 20 VU)", k6["baseline"], k6["optimized"]))
        bar_chart("k6: sebelum vs sesudah", k6["baseline"], k6["optimized"],
                  ["Halaman / p95 (ms)", "API / p95 (ms)", "Throughput (req/s)"], "chart-k6.png")
    else:
        sections.append("_Data k6 belum lengkap (butuh baseline dan optimized)._\n")

    (REPORTS / "comparison.md").write_text("\n".join(sections))
    print("Tersimpan: reports/comparison.md dan grafik PNG di folder reports/")


if __name__ == "__main__":
    main()
