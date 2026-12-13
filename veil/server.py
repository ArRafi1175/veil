import asyncio
from contextlib import asynccontextmanager
from collections import OrderedDict
import hashlib
import json
import os
from time import monotonic, perf_counter

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image, ImageOps

from veil.engine import CHECKSUM, REVISION, ROOT, DiffVax, quality
from veil.images import MAX_BYTES, decode, png


@asynccontextmanager
async def lifespan(app):
    app.state.engine = None
    app.state.busy = False
    try:
        app.state.engine = await asyncio.to_thread(DiffVax)
    except (OSError, ValueError, RuntimeError):
        print("DiffVax unavailable. Run npm run doctor and npm run setup.")
    yield


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
recent = OrderedDict()
if allowed_hosts := os.environ.get("VEIL_ALLOWED_HOSTS"):
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=allowed_hosts.split(","))


@app.middleware("http")
async def headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; img-src 'self' blob:; style-src 'self' 'unsafe-inline'; "
        "object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
    )
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/api/health")
def health(request: Request):
    engine = request.app.state.engine
    return {"ready": engine is not None, "device": str(engine.device) if engine else None,
            "revision": REVISION, "sha256": CHECKSUM, "engine": "DiffVax"}


@app.get("/making-media/{asset}")
def making_media(asset: str):
    files = {
        "desktop-workspace.mp4": ("development/edited/desktop-workspace.mp4", "video/mp4"),
        "desktop-workspace.vtt": ("captions/desktop-workspace.vtt", "text/vtt"),
        "desktop-result.png": ("screenshots/desktop-result.png", "image/png"),
    }
    if asset not in files:
        raise HTTPException(404)
    relative, media_type = files[asset]
    path = ROOT / "media" / relative
    if not path.is_file():
        raise HTTPException(404)
    return FileResponse(path, media_type=media_type)


def process(raw, action, engine):
    image, metadata = decode(raw)
    if action == "inspect":
        return {"width": image.width, "height": image.height, "metadata": metadata}
    if action == "clean":
        return Response(png(image), media_type="image/png")
    if image.mode == "RGBA":
        raise ValueError("Protection currently requires an opaque image. Metadata cleaning supports transparency.")
    if min(image.size) < 7 or min(image.size) * 512 < max(image.size) * 7:
        raise ValueError("The image is too narrow for the protection workspace.")
    fitted = image if max(image.size) <= 512 else ImageOps.contain(image, (512, 512), Image.Resampling.LANCZOS)
    if min(fitted.size) < 7:
        raise ValueError("The image is too narrow for the protection workspace.")
    if action == "reference":
        return Response(png(fitted), media_type="image/png")
    x, y = (512 - fitted.width) // 2, (512 - fitted.height) // 2
    box = (x, y, x + fitted.width, y + fitted.height)
    padded = Image.new("RGB", (512, 512))
    padded.paste(fitted, (x, y))
    start = perf_counter()
    protected = engine.protect(padded).crop(box)
    seconds = perf_counter() - start
    measurements = quality(fitted, protected)
    return Response(png(protected), media_type="image/png",
                    headers={"X-Veil-Metrics": json.dumps(measurements),
                             "X-Veil-Seconds": f"{seconds:.3f}",
                             "X-Veil-Size": f"{fitted.width}x{fitted.height}"})


@app.post("/api/{action}")
async def image_action(action: str, request: Request):
    if action not in ("inspect", "clean", "protect", "reference"):
        raise HTTPException(404)
    origin = request.headers.get("origin")
    if origin and origin != f"{request.url.scheme}://{request.headers.get('host')}":
        raise HTTPException(403, "Open VEIL directly on its hosting address.")
    if request.headers.get("content-type") != "application/octet-stream":
        raise HTTPException(415, "Send image bytes using application/octet-stream.")
    state = request.app.state
    if action == "protect" and state.engine is None:
        raise HTTPException(503, "The local protection model is unavailable.")
    if state.busy:
        raise HTTPException(429, "VEIL is processing another image. Try again shortly.")
    key = hashlib.sha256((request.client.host if request.client else "").encode()).digest()
    now = monotonic()
    count, expires = recent.pop(key, (0, now + 60))
    if now >= expires:
        count, expires = 0, now + 60
    recent[key] = (count + 1, expires)
    if len(recent) > 512:
        recent.popitem(last=False)
    if count >= 30:
        raise HTTPException(429, "Too many image requests. Try again in a minute.")
    state.busy = True
    try:
        raw = bytearray()
        async with asyncio.timeout(15):
            async for part in request.stream():
                if len(raw) + len(part) > MAX_BYTES:
                    raise HTTPException(413, "The file exceeds 12 MiB.")
                raw.extend(part)
        return await asyncio.to_thread(process, raw, action, state.engine)
    except TimeoutError as error:
        raise HTTPException(408, "The image upload timed out.") from error
    except ValueError as error:
        raise HTTPException(422, str(error)) from error
    except (RuntimeError, MemoryError) as error:
        raise HTTPException(503, "Processing failed. Restart the local host if the error persists.") from error
    finally:
        state.busy = False


if (ROOT / "dist").is_dir():
    app.mount("/", StaticFiles(directory=ROOT / "dist", html=True), name="site")
