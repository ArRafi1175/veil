# Image quality

SSIM (structural similarity) uses scikit-image and compares local image structure. PSNR expresses squared pixel error in decibels. Identical RGB arrays have infinite PSNR, serialised as null and rendered as infinity. MAE averages the absolute channel difference across all RGB channels on a 0–255 scale.

VEIL also counts the fraction of output pixels where at least one RGB channel changed. A zero result means the model's changes did not survive PNG quantisation and cropping. For a paired editing test, download the control PNG alongside the DiffVax PNG. The control uses the same orientation, colour handling, fitted dimensions, and format. It skips model inference.

API scores compare the decoded, sRGB-converted original at the fitted resolution with the output. Resizing, profile conversion and metadata changes are outside those scores. The browser's amplified view renders absolute RGB differences at 16× with browser resampling. The 0.90 SSIM warning is a review prompt, without a calibrated perceptual threshold.
