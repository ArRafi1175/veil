# Research

DiffVax is an ICLR 2026 method by Tarik Can Ozden and colleagues. Its NestedUNet learns image-conditioned perturbations against diffusion-based editing and predicts them in one pass. The published workflow applies the perturbation outside a supplied inpainting mask. VEIL's workspace uses whole-image inference and a fit-and-pad adapter for arbitrary aspect ratios. These choices require independent evidence for editing resistance.

PhotoGuard by Hadi Salman and colleagues optimises an image through a diffusion encoder or the full editing model, per image. It is a useful comparison, but its iterative optimisation and heavier editing stack make it a poor default for the first local release.

- [DiffVax research](https://diffvax.github.io/)
- [DiffVax implementation](https://github.com/ozdentarikcan/DiffVax)
- [PhotoGuard paper](https://arxiv.org/abs/2302.06588)
- [PhotoGuard implementation](https://github.com/MadryLab/photoguard)
