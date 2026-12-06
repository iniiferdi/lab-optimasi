#!/usr/bin/env python3
"""Mengonversi gambar sumber (JPEG besar) menjadi WebP responsif.

Pemakaian:
  git checkout baseline -- public/images        # ambil gambar asli dari branch baseline
  pip install pillow
  python3 scripts/optimize-images.py            # hasil: public/images/*-<lebar>.webp
"""
import sys
from pathlib import Path

from PIL import Image

IMAGES_DIR = Path(__file__).resolve().parent.parent / "public" / "images"
VARIANTS = {
    "hero": {"widths": (960, 1600), "quality": 70},
    "product": {"widths": (400, 800), "quality": 72},
}


def convert(source: Path, widths, quality):
    with Image.open(source) as image:
        image = image.convert("RGB")
        for width in widths:
            height = round(image.height * width / image.width)
            target = source.with_name(f"{source.stem}-{width}.webp")
            image.resize((width, height), Image.LANCZOS).save(target, "WEBP", quality=quality, method=6)
            print(f"{target.name}: {target.stat().st_size / 1024:.1f} KB")


def main():
    sources = sorted(IMAGES_DIR.glob("*.jpg"))
    if not sources:
        sys.exit("Tidak ada .jpg di public/images. Jalankan: git checkout baseline -- public/images")
    for source in sources:
        kind = "hero" if source.stem == "hero" else "product"
        convert(source, **VARIANTS[kind])


if __name__ == "__main__":
    main()
