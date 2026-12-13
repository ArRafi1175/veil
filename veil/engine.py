import hashlib
import importlib.util
import os
from pathlib import Path

import numpy as np
from PIL import Image
from skimage.metrics import structural_similarity
import torch

ROOT = Path(__file__).resolve().parents[1]
REVISION = "77fe66a8e6d50223a929081ec0851d9a49153903"
CHECKSUM = "b52500bf07a23aaf3d499adfaebe3e894c5d4fe2b4607fd6aa7fa64665bc43c0"
UPSTREAM = ROOT / ".research/DiffVax"
WEIGHTS = UPSTREAM / "checkpoints/diffvax_trained.pth"


class DiffVax:
    def __init__(self):
        with WEIGHTS.open("rb") as source:
            if hashlib.file_digest(source, "sha256").hexdigest() != CHECKSUM:
                raise ValueError("DiffVax checkpoint checksum mismatch.")
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        if self.device.type == "cpu":
            torch.set_num_threads(min(4, os.cpu_count() or 1))
        spec = importlib.util.spec_from_file_location("upstream_diffvax", UPSTREAM / "src/diffvax/model.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        self.model = module.NestedUNet(num_classes=3)
        state = torch.load(WEIGHTS, map_location="cpu", weights_only=True)
        self.model.load_state_dict(state)
        self.model.to(self.device).eval()

    @torch.inference_mode()
    def protect(self, image, edit_mask=None):
        if image.size != (512, 512) or image.mode != "RGB":
            raise ValueError("DiffVax requires a 512 × 512 RGB image.")
        source = torch.from_numpy(np.array(image)).to(self.device, dtype=torch.float32)
        source = source.permute(2, 0, 1).unsqueeze(0) / 127.5 - 1
        delta = self.model(source).half()
        if edit_mask is not None:
            mask = torch.from_numpy(np.array(edit_mask.convert("L")) >= 128).to(self.device)
            delta = delta * ~mask
        pixels = ((source + delta).clamp(-1, 1) + 1) * 127.5
        return Image.fromarray(pixels[0].permute(1, 2, 0).round().byte().cpu().numpy())


def quality(original, protected):
    a, b = np.asarray(original), np.asarray(protected)
    if a.shape != b.shape or a.ndim != 3 or min(a.shape[:2]) < 7:
        raise ValueError("Metrics require matching RGB image dimensions of at least 7 × 7.")
    difference = a.astype(np.float32) - b
    mse = float(np.mean(difference ** 2))
    return {
        "ssim": float(structural_similarity(a, b, channel_axis=-1, data_range=255)),
        "psnr": float(10 * np.log10(255 ** 2 / mse)) if mse else None,
        "mae": float(np.mean(np.abs(difference))),
        "changed_pixel_fraction": float(np.mean(np.any(difference != 0, axis=-1))),
    }
