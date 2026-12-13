# VEIL

**Your image. Your consent. Your control.**

VEIL is a local research prototype for experimental resistance to unwanted AI image editing. It runs genuine DiffVax inference and lets you inspect, measure and download the resulting PNG. Use images you own or have permission to protect.

![VEIL desktop workspace](media/screenshots/desktop-result.png)

## Run locally

Windows was tested with Node.js 24, Python 3.13 (with the Python launcher), Git, and 16 GB RAM. The scripts also select a POSIX virtual environment on macOS and Linux. Those platforms were not tested.

```sh
npm run setup
npm run doctor
npm run host
```

Setup installs dependencies into a project-local virtual environment, checks out the upstream DiffVax revision, verifies the 36.8 MB checkpoint, and builds the frontend. PyTorch is the largest required dependency. Setup does not download an editing model or require a service account. The host prints its actual loopback URL. Stop it with Ctrl+C.

Use `npm run dev` to rebuild and host, `npm run test` for Python tests and frontend lint, and `npm run build` for a standalone production build. Install Playwright Chromium with `npx playwright install chromium` before `npm run test:e2e`.

## Use from a phone

```sh
npm run host -- --phone --port 4173
```

Connect both devices to the same trusted network and scan the QR for the reachable interface. Open the detected Wi-Fi address if multiple addresses are listed. LAN HTTP sends image bytes unencrypted. For a trusted HTTPS setup, pass `--https path/to/cert.pem path/to/key.pem` and configure certificates trusted by both devices. Use the browser’s installation command on trusted HTTPS or localhost.

## Evidence

The pinned checkpoint ran on CPU on a synthetic 512 × 512 mug illustration in 1.0013 s after a 0.0960 s model load. SSIM was 0.99989, PSNR was 66.11 dB, and RGB MAE was 0.00516 on a 0–255 scale. These metrics describe an individual output’s visual fidelity. See the [benchmark report](docs/BENCHMARKS.md) for evaluation scope and reproducibility.

The one experimental protection mode accepts opaque JPEG, WebP and PNG images. It fits them within 512 × 512 pixels and exports PNG. The separate metadata cleaner supports transparency and preserves oriented dimensions. Re-encoding can remove embedded copyright or digital provenance. VEIL uses no database, analytics or third-party image service. Use a trusted host.

- [Architecture](docs/ARCHITECTURE.md)
- [Model card](MODEL_CARD.md)
- [Privacy](docs/PRIVACY.md)
- [Implementation status](IMPLEMENTATION_STATUS.md)
- [The Making of VEIL](docs/the-making-of-veil/README.md)
- [Judge guide](JUDGE_GUIDE.md)

The controlled inpainting test produced a blue mug from both inputs. The [raw outputs](docs/BENCHMARKS.md) show why VEIL's evidence is too narrow for an editing-resistance claim in this configuration.
