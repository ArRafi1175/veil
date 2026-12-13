from io import BytesIO
import json
from pathlib import Path

from PIL import Image

from veil.engine import quality

ROOT = Path("public/lab")


def convert(image, fmt, **kwargs):
    stream = BytesIO()
    image.save(stream, format=fmt, **kwargs)
    stream.seek(0)
    with Image.open(stream) as result:
        return result.convert("RGB")


def main():
    original = Image.open(ROOT / "original.png").convert("RGB")
    protected = Image.open(ROOT / "protected.png").convert("RGB")
    operations = {
        "PNG lossless": lambda image: convert(image, "PNG"),
        "JPEG quality 90": lambda image: convert(image, "JPEG", quality=90),
        "WebP quality 85": lambda image: convert(image, "WEBP", quality=85),
        "256px downsample": lambda image: image.resize((256, 256), Image.Resampling.LANCZOS),
        "Screenshot-like 384px resampling and PNG": lambda image: convert(
            image.resize((384, 384), Image.Resampling.BILINEAR), "PNG"),
    }
    rows = {name: quality(operation(original), operation(protected)) for name, operation in operations.items()}
    report = {
        "scope": "Pixel differences after applying the same export to both images. This cannot establish editing resistance.",
        "results": rows,
    }
    (ROOT / "robustness.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
