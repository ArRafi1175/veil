import argparse
import hashlib
import json
from pathlib import Path
from time import perf_counter

import numpy as np
from PIL import Image, ImageDraw
import torch

from veil.engine import quality


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("snapshot", type=Path, help="Local, pinned SafeTensors Diffusers snapshot")
    args = parser.parse_args()
    from diffusers import StableDiffusionInpaintPipeline

    torch.set_num_threads(8)
    pipe = StableDiffusionInpaintPipeline.from_pretrained(
        args.snapshot, local_files_only=True, use_safetensors=True, variant="fp16",
        torch_dtype=torch.float32
    )
    path = Path("public/lab")
    mask = Image.new("L", (512, 512))
    ImageDraw.Draw(mask).rounded_rectangle((146, 100, 433, 359), 26, fill=255)
    mask.save(path / "edit-mask.png")
    prompt = "a cobalt blue ceramic coffee mug, stylized digital illustration, on a dark green table"
    seed, steps = 29, 12
    outputs = []
    elapsed = []
    for filename in ("original", "protected"):
        with Image.open(path / f"{filename}.png") as source:
            start = perf_counter()
            image = pipe(prompt=prompt, image=source.convert("RGB"), mask_image=mask,
                         width=512, height=512, strength=1.0, guidance_scale=7.5,
                         num_inference_steps=steps, generator=torch.Generator().manual_seed(seed)).images[0]
        elapsed.append(round(perf_counter() - start, 3))
        image.save(path / f"edited-{filename}.png")
        outputs.append(image)
    region = np.asarray(mask) > 0
    a, b = (np.asarray(image).astype(np.float32) for image in outputs)
    report = {
        "editor": "stable-diffusion-v1-5/stable-diffusion-inpainting",
        "revision": args.snapshot.name,
        "editor_weights_sha256": {},
        "licence": "CreativeML Open RAIL-M",
        "scheduler": type(pipe.scheduler).__name__,
        "prompt": prompt, "seed": seed, "steps": steps, "strength": 1.0, "guidance_scale": 7.5,
        "device": "cpu", "editing_seconds": elapsed,
        "difference_between_edits": quality(*outputs),
        "masked_region_mae": float(np.abs(a - b)[region].mean()),
        "interpretation": "Pixel differences between outputs are not a measure of prompt compliance. This is one synthetic illustration and one seed.",
    }
    for weights in sorted(args.snapshot.rglob("*.safetensors")):
        with weights.open("rb") as stream:
            report["editor_weights_sha256"][weights.relative_to(args.snapshot).as_posix()] = hashlib.file_digest(stream, "sha256").hexdigest()
    (path / "editing.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
