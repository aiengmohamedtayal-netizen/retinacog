# Privacy

- Uploaded images are processed **in memory** and are not written to disk or a database.
- The frontend keeps images only as temporary Object URLs (revoked on cleanup); nothing is stored in `localStorage`.
- Logs never contain image bytes, base64 payloads, EXIF metadata or original filenames.
- There is no authentication, analytics, or third-party tracking.
- Do not upload real patient data to a shared or public deployment of this research prototype.
