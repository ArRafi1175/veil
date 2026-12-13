import json
from pathlib import Path
import platform
from time import perf_counter

from PIL import Image, ImageDraw
import torch

from veil.engine import CHECKSUM, REVISION, DiffVax, quality


def main():
    path = Path("outputs/proof")
    path.mkdir(parents=True, exist_ok=True)
    image = Image.new("RGB", (512, 512))
    draw = ImageDraw.Draw(image)
    for y in range(512):
        draw.line((0, y, 512, y), fill=(24 + y // 6, 45 + y // 8, 56 + y // 8))
    draw.ellipse((69, 235, 440, 418), fill="#263e38")
    draw.rounded_rectangle((157, 113, 349, 352), 28, fill="#dd814d")
    draw.arc((258, 150, 430, 306), -90, 90, fill="#f2cda5", width=23)
    draw.ellipse((159, 106, 347, 163), fill="#f2cda5")
    draw.ellipse((177, 116, 330, 153), fill="#664137")
    image.save(path / "original.png")
    start = perf_counter()
    engine = DiffVax()
    load = perf_counter() - start
    start = perf_counter()
    result = engine.protect(image)
    inference = perf_counter() - start
    result.save(path / "protected.png")
    with Image.open(path / "protected.png") as output:
        output.verify()
    report = dict(platform=platform.platform(), torch=torch.__version__, device=str(engine.device),
                  model_revision=REVISION, checkpoint_sha256=CHECKSUM,
                  model_load_seconds=round(load, 4), inference_seconds=round(inference, 4),
                  dimensions=list(image.size), mask="none, exploratory whole-image mode",
                  **quality(image, result))
    (path / "report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
