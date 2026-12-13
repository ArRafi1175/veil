from pathlib import Path

from PIL import Image, ImageDraw

for name, size in (("icon-192", 192), ("icon-512", 512), ("maskable", 512)):
    image = Image.new("RGB", (size * 2, size * 2), "#101110")
    draw = ImageDraw.Draw(image)
    for path in (((15, 19), (24, 19), (33, 43), (29, 50)),
                 ((31, 19), (38, 19), (42, 30), (38, 38)),
                 ((45, 19), (52, 19), (46, 32), (42, 22))):
        draw.polygon([(x * size / 32, y * size / 32) for x, y in path], fill="#d2f89c")
    image.resize((size, size), Image.Resampling.LANCZOS).save(Path("public") / f"{name}.png")
