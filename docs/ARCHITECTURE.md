# Architecture

`src/` contains the React/TypeScript interface and browser object URL lifecycle. `public/` contains the installable shell, app icons and static synthetic benchmark assets. `veil/images.py` validates and normalises pixels. `veil/engine.py` verifies and initialises the upstream network, runs inference and calculates quality. `veil/server.py` serves the app and bounded same-origin image endpoints. `tools/` contains hosting, setup, and benchmark entry points. `tests/` contains API and browser tests.

The browser sends image bytes without personal filenames to the same-origin FastAPI host. One PyTorch model is loaded at startup. Validation and compute run on a backend thread within one active processing slot. Responses contain PNG bytes plus metrics headers. The browser holds image previews in object URLs and revokes them on replacement or removal. The service worker caches only the application shell and static assets.
