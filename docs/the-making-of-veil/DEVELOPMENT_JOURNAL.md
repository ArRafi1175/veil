# Development journal

## 12 December 2026

Cloned the authorised GitHub repository. The repository was empty. Read Anti-Slop and selected a darkroom visual direction. Found a Windows host with Node.js 24, Python 3.13 through the Windows launcher, an i7-14650HX and an RTX 4060 Laptop GPU. Compared the compact DiffVax feed-forward checkpoint with PhotoGuard's per-image iterative method. Selected DiffVax for a local prototype.

## 13 December 2026

Initial proof work exposed a yanked NumPy 2.4.0 release during installation, so the project pins 2.4.1. Loaded the verified DiffVax state using PyTorch on CPU. A synthetic illustration produced a valid PNG in 1.0013 s. Committed the checkpoint provenance, proof and processing pipeline in 368e3a0. Built the React workspace around that real output and verified real completion paths in Playwright.

The first full-precision SafeTensors download attempt for the editor retrieved only configuration files. The pinned mirror publishes SafeTensors in its fp16 variant, so the evaluation uses that variant and casts weights to float32 for CPU compute. See the [experiment log](EXPERIMENTS.md). The [media index](MEDIA_INDEX.md) links recordings of later working flows. The initial clone and first model load were captured in command output and measurement files.

The paired inpainting benchmark finished locally. Both outputs rendered the requested blue mug, so the site presents this case as a failure to prevent the edit. All images, model hashes and experimental settings are published in Protection Lab.

## 13 December 2026, validation

The final browser test initially matched both the protected fixture and an edited output by partial alt text. The selector now uses an exact match. Phone mode initially failed in a redirected Windows terminal that used cp1252. The QR log now emits UTF-8 with a four-module quiet zone. Phone mode displayed the QR and served the loopback health check. Probes to LAN addresses timed out from the development environment.
