# Security Policy

- Report vulnerabilities privately via GitHub Security Advisories on this repository.
- Never commit secrets, `.env` files, tokens, or the model checkpoint.
- The API validates upload size, MIME type, magic bytes and image dimensions; strips EXIF from
  derived images; returns structured errors with no stack traces; restricts CORS to configured origins
  (wildcards are rejected in production).
- The checkpoint is loaded only after size + SHA-256 verification; `weights_only=False` is used
  solely as a fallback on the hash-verified file. Never load an unverified checkpoint.
- `scripts/verify_repository.py` scans tracked files and history for secrets and forbidden artifacts.
