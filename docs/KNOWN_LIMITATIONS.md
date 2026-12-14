# Known Limitations

- Internal test accuracy 0.7678 (400/521, float32); external IDRiD ≈ 0.4535 (234/516) → strong domain shift.
- Single checkpoint; calibration (T = 0.9135) was fit on the internal distribution only.
- Grad-CAM shows model attention, not verified lesion localization.
- Not clinically validated; not a medical device.
- CPU inference is the tested path (Linux). GPU (`RETINACOG_DEVICE=cuda`) is supported but untested here.
- PyTorch ≥ 2.6 `weights_only=True` cannot load the checkpoint (it contains RNG state); the loader falls back to
  `weights_only=False` only after verifying size + SHA-256.
- Model download automation requires a direct URL; Google Drive "view" links are not supported/tested.
- Windows and macOS commands are documented but untested.
- No authentication, rate limiting or persistent storage (by design; local research use).
