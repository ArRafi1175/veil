# Image quality

SSIM (structural similarity) uses scikit-image and compares local image structure. PSNR expresses squared pixel error in decibels. Identical RGB arrays have infinite PSNR, serialised as null and rendered as infinity. MAE averages the absolute channel difference across all RGB channels on a 0–255 scale.

API scores compare the decoded, sRGB-converted original at the fitted resolution with the output. Resizing, profile conversion and metadata changes are outside those scores. The browser's amplified view renders absolute RGB differences at 16× with browser resampling. The 0.90 SSIM warning is a review prompt, without a calibrated perceptual threshold.
