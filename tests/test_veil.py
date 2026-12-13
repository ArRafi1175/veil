from io import BytesIO

from fastapi.testclient import TestClient
import numpy as np
from PIL import Image
import pytest

from veil.engine import DiffVax, WEIGHTS, quality
from veil.images import decode, png
from veil.server import app

HEADERS = {"Content-Type": "application/octet-stream"}


def fixture(fmt="PNG", mode="RGB", size=(24, 16), **args):
    file = BytesIO()
    Image.new(mode, size).save(file, format=fmt, **args)
    return file.getvalue()


@pytest.mark.parametrize("fmt", ["JPEG", "PNG", "WEBP"])
def test_formats(fmt):
    result, _ = decode(fixture(fmt))
    assert result.size == (24, 16)
    assert result.mode == "RGB"


@pytest.mark.parametrize("data", [b"damaged", fixture("GIF"), fixture()[:30]])
def test_bad_images(data):
    with pytest.raises(ValueError):
        decode(data)


def test_pixel_limit(monkeypatch):
    monkeypatch.setattr("veil.images.MAX_PIXELS", 20)
    with pytest.raises(ValueError, match="megapixels"):
        decode(fixture())


def test_orientation_metadata_colour_and_transparency():
    exif = Image.Exif()
    exif[274], exif[272] = 6, "Test fixture"
    image, metadata = decode(fixture("JPEG", exif=exif))
    assert image.size == (16, 24)
    assert metadata["Device information"]
    with Image.open(BytesIO(png(image))) as reencoded:
        assert not reencoded.getexif()
        assert reencoded.mode == "RGB"
    alpha, _ = decode(fixture(mode="RGBA"))
    assert alpha.mode == "RGBA" and alpha.getpixel((0, 0))[-1] == 0


def test_quality():
    image = Image.new("RGB", (12, 12))
    assert quality(image, image) == {"ssim": 1.0, "psnr": None, "mae": 0.0, "changed_pixel_fraction": 0.0}
    modified = Image.fromarray(np.full((12, 12, 3), 10, dtype=np.uint8))
    assert quality(image, modified)["mae"] == 10.0
    assert quality(image, modified)["ssim"] < 1
    assert quality(image, modified)["changed_pixel_fraction"] == 1.0
    with pytest.raises(ValueError):
        quality(image, Image.new("RGB", (6, 6)))


def test_real_model():
    if not WEIGHTS.exists():
        pytest.skip("Run npm run setup for the real checkpoint.")
    model = DiffVax()
    with Image.open("public/lab/original.png") as original:
        output = model.protect(original)
        assert output.size == original.size
        assert 0.95 < quality(original, output)["ssim"] < 1
    with pytest.raises(ValueError):
        model.protect(Image.new("RGB", (32, 32)))


def test_http_pipeline(monkeypatch):
    with TestClient(app) as client:
        health = client.get("/api/health")
        assert health.status_code == 200
        assert health.json()["revision"].startswith("77fe66")
        bad_origin = {**HEADERS, "Origin": "http://unrelated.invalid"}
        assert client.post("/api/inspect", content=fixture(), headers=bad_origin).status_code == 403
        assert client.post("/api/inspect", content=b"bad", headers=HEADERS).status_code == 422
        response = client.post("/api/clean", content=fixture(), headers=HEADERS)
        assert response.headers["cache-control"] == "no-store"
        with Image.open(BytesIO(response.content)) as image:
            assert image.size == (24, 16)
        reference = client.post("/api/reference", content=fixture(size=(640, 320)), headers=HEADERS)
        assert reference.status_code == 200
        with Image.open(BytesIO(reference.content)) as image:
            assert image.size == (512, 256)
            assert image.getpixel((0, 0)) == (0, 0, 0)
        if health.json()["ready"]:
            result = client.post("/api/protect", content=fixture(), headers=HEADERS)
            assert result.status_code == 200
            assert "ssim" in result.headers["x-veil-metrics"]
            assert result.headers["x-veil-size"] == "24x16"
        monkeypatch.setattr("veil.server.MAX_BYTES", 8)
        assert client.post("/api/inspect", content=fixture(), headers=HEADERS).status_code == 413
        app.state.busy = True
        assert client.post("/api/inspect", content=b"0", headers=HEADERS).status_code == 429
