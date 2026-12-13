# Model selection

DiffVax provides a compact pretrained checkpoint and a single forward pass. The checked-in upstream checkpoint is 36,782,602 bytes. The repository has an MIT licence, including the code. The checkpoint is distributed in the same repository under its root licence without a separate model card or clearly stated checkpoint terms. Confirm explicit checkpoint redistribution and commercial rights with the authors before a public or commercial release. VEIL fetches from upstream during setup and keeps the binary outside its own repository.

The tested Python 3.13, PyTorch 2.9.1 CPU path runs on Windows. The host also has an RTX 4060 Laptop GPU with 8,188 MiB VRAM. CUDA builds of PyTorch, Apple Silicon, ONNX Runtime and browser inference require separate compatibility checks.
