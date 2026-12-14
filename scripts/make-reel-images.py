"""Make 600px-tall WebP copies of the UX project covers for the Home hero reel.
Run from anywhere: python scripts/make-reel-images.py (originals are not touched)."""
import json
from pathlib import Path
from PIL import Image

SRC = Path(__file__).resolve().parent.parent / "src"
IMAGES = SRC / "assets" / "images"
SOURCE, OUTPUT, HEIGHT = IMAGES / "ux", IMAGES / "reel", 600
SKIP_PROJECTS = {"aerd-database"}  # project folders that stay out of the reel

Image.MAX_IMAGE_PIXELS = None  # some mockups are very large
OUTPUT.mkdir(exist_ok=True)
for old in OUTPUT.glob("*.webp"):  # this folder only holds generated copies
    old.unlink()

manifest, total = [], 0
for src in sorted(SOURCE.glob("*/*.webp")):
    if src.stem.lower() != "cover" or src.parent.name in SKIP_PROJECTS:
        continue
    out = OUTPUT / f"{src.parent.name}--{src.stem.lower()}.webp"
    with Image.open(src) as im:
        height = min(HEIGHT, im.height)
        width = round(im.width * height / im.height)
        im.resize((width, height), Image.LANCZOS).save(out, "WEBP", quality=76, method=6)
    manifest.append({"file": out.name, "project": src.parent.name, "ratio": round(width / height, 4)})
    total += out.stat().st_size

(SRC / "data" / "reelImages.json").write_text(json.dumps(manifest, indent=2) + "\n")
print(f"{len(manifest)} images, {total / 1024 / 1024:.2f} MB")
