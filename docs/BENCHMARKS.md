# Benchmarks

## Gemini and checkpoint follow-up

In a manual Gemini run, the same flower-garden background prompt succeeded on both the original and the VEIL PNG. These were independent chats, with an uncontrolled seed. The original and the VEIL PNG differed in format or preprocessing as well as pixel changes. The outcome shows that VEIL did not stop this edit. Private images and account outputs are excluded.

VEIL's model uses stored batch-normalization statistics via PyTorch evaluation mode. The upstream demo loads the network in its default training mode, which uses statistics from the current image. Isolating that setting with VEIL's same whole-image input and PNG conversion increased synthetic-fixture MAE from 0.005 to 12.405 and reduced SSIM from 0.99989 to 0.85328. This variant introduced substantially greater pixel changes and was left out of the application. Its Gemini resistance was not established.

## First local proof

- Windows 11, Intel Core i7-14650HX, 15.7 GiB RAM, Python 3.13, PyTorch 2.9.1 CPU.
- NVIDIA RTX 4060 Laptop GPU detected with 8,188 MiB VRAM. The CPU build was used.
- Generated a first-party synthetic mug illustration, verified the pinned checkpoint, applied one full-frame forward pass, saved PNG and verified its valid encoding.
- Model load 0.0960 s, inference 1.0013 s. On the 512 × 512 illustration, SSIM 0.999886, PSNR 66.1069 dB, MAE 0.005161.
- One observed run. These are elapsed wall-clock measurements, with no GPU or memory-peak measurement.
- Raw evidence is in [report.json](../public/lab/report.json). Reproduce with `python -m tools.proof` from the project environment.

## Sharing transformations

Applied the same transform to both reference images. PNG preserved the original measurements. Mean absolute pixel differences were 0.007295 after JPEG quality 90, 0.037217 after WebP quality 85, 0.002324 after 256 px Lanczos downsampling, and 0.006092 after 384 px bilinear resampling followed by PNG. These figures show how the pixel differences changed in this case. They do not establish whether an editor was affected. The screenshot-like case is simulated resampling. See [robustness.json](../public/lab/robustness.json) and reproduce with `python -m tools.robustness`.

## Controlled editing experiment

Stable Diffusion Inpainting, mirror revision `8a4288a76071f7280aedbdb3253bdb9e9d5d84bb`, CreativeML Open RAIL-M. The same 512 × 512 input framing, edit mask, prompt, DDIM scheduler, seed 29, 12 steps and guidance scale 7.5 were used for both runs. The published fp16 SafeTensors weights were upcast to float32 for CPU inference. The first edit took 136.392 s, the second 51.570 s. Run timing includes other host load and warm-up effects.

**The edit succeeded on both inputs.** Both outputs depict a cobalt blue ceramic mug. Shape, pattern and artefacts differ. Between-edit SSIM was 0.8465, PSNR was 16.79 dB and masked-region RGB MAE was 42.97. These measure output divergence. Both images meet the requested colour change in visual inspection. This is one seed and one synthetic input. The study evaluates the VEIL whole-image adapter, without reproducing the paper's complete evaluation.

- [Original edit](../public/lab/edited-original.png) and [edit from DiffVax output](../public/lab/edited-protected.png)
- [Identical edit mask](../public/lab/edit-mask.png) and [full settings, checksums and measurements](../public/lab/editing.json)
- [Editor model card](https://huggingface.co/stable-diffusion-v1-5/stable-diffusion-inpainting)

Optional reproduction uses `diffusers==0.37.0`, `transformers==4.57.6`, `accelerate==1.12.0`, and `huggingface-hub==0.36.2`. Download the pinned repository snapshot with model configs, tokenizer, scheduler, feature extractor and the four fp16 SafeTensors files. Run `python -m tools.edit_benchmark <snapshot path>`. This optional editor is larger than the core setup and requires no account for this public snapshot.

## Input-size and memory check

The CPU pipeline was measured after warm-up with 256 × 256, 512 × 512, 1920 × 1080 and 4000 × 3000 derivatives of the synthetic image. The four runs took 2.99–3.61 s end to end, excluding HTTP transport. Sampled process resident memory peaked at 1,353.5 MiB (20 ms sampling). This includes Python, PyTorch, the checkpoint, image buffers and the PNG fixture preparation. The input-size trial ran under different host load from the initial 1.0013 s proof and is a separate observation. Small inputs retained their dimensions. Larger inputs were reduced to 512 × 288 and 512 × 384 in the two tested aspect ratios.

See [performance.json](../public/lab/performance.json). Reproduce with `python -m tools.performance` after installing the optional benchmark dependencies.
