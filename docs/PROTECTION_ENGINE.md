# Protection engine

Engine identifier `diffvax`. Upstream revision `77fe66a8e6d50223a929081ec0851d9a49153903`. Checkpoint SHA-256 `b52500bf07a23aaf3d499adfaebe3e894c5d4fe2b4607fd6aa7fa64665bc43c0`. The loader verifies SHA-256 and loads the pinned checkpoint with PyTorch `weights_only=True`. Setup fetches the code from the same pinned checkout.

The engine accepts a 512 × 512 RGB tensor normalised to [-1, 1]. It applies NestedUNet's predicted perturbation, clamps the channels, rounds to eight bits and returns RGB. The website fits oriented images into the model canvas with aspect ratio preserved, pads the unused region and crops the output back to the fitted dimensions. It exposes one whole-image setting. The engine has an optional mask parameter for research use. The API reports model revision, checksum, readiness and compute device.

The 512 × 512 network canvas is separate from the output dimensions. Inputs already within that bound are padded for inference and cropped back without spatial scaling. Larger inputs are downsampled as needed.
