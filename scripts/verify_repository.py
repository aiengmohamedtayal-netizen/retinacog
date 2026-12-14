#!/usr/bin/env python3
"""Repository delivery gate: structure, forbidden artifacts, secrets, paths.

Usage: python3 scripts/verify_repository.py [--history]
Exit code 0 = all checks passed, 1 = at least one failure.
"""

from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

ESSENTIAL_FILES = [
    "README.md", "LICENSE", "CITATION.cff", "DATA_CARD.md", "MODEL_CARD.md",
    "SECURITY.md", "PRIVACY.md", "CONTRIBUTING.md", "CHANGELOG.md",
    ".gitignore", ".env.example", "package.json", "pnpm-workspace.yaml",
    "docker-compose.yml", ".github/workflows/ci.yml",
    "apps/web/package.json", "apps/web/.env.example",
    "apps/api/pyproject.toml", "apps/api/.env.example", "apps/api/Dockerfile",
    "apps/api/scripts/download_model.py", "apps/api/scripts/verify_model.py",
    "docs/api/openapi.json", "docs/handoff/LOCAL_SETUP.md",
    "docs/handoff/MODEL_SETUP.md", "docs/handoff/TROUBLESHOOTING.md",
    "docs/handoff/FRESH_CLONE_VERIFICATION.md",
    "docs/handoff/BACKEND_FRONTEND_INTEGRATION.md",
    "docs/handoff/REPOSITORY_DELIVERY_REPORT.md",
    "models/MODEL_METADATA.json", "models/MODEL_CHECKSUM.sha256",
    "ml/config/class_mapping.json", "ml/config/temperature.json",
    "ml/config/review_policy.yaml", "ml/model_registry.json",
]
DIRS = ["apps/web", "apps/api", "docs", "ml", "data", "models", "notebooks", "reports",
        "scripts", ".github"]
ENV_VARS = {
    "apps/api/.env.example": [
        "RETINACOG_MODEL_PATH", "RETINACOG_MODEL_URL", "RETINACOG_MODEL_SHA256",
        "RETINACOG_MODEL_SIZE_BYTES", "RETINACOG_CORS_ORIGINS", "RETINACOG_TEMPERATURE",
    ],
    "apps/web/.env.example": ["VITE_ANALYSIS_MODE", "VITE_API_BASE_URL"],
}
README_SECTIONS = [
    "Quick Start", "Model", "Troubleshooting", "Docker", "Testing", "Limitations",
    "Disclaimer", "License", "Architecture", "Prerequisites",
]
FORBIDDEN_NAME = re.compile(
    r"(^|/)(node_modules|dist|\.venv|venv|__pycache__|playwright-report|test-results|"
    r"coverage|\.idea|\.vscode)(/|$)|\.(pth|pt|ckpt|onnx|safetensors|pyc|log)$|"
    r"(^|/)\.env(\.(?!example$)[^/]*)?$|(^|/)(\.DS_Store|Thumbs\.db)$"
)
IMAGE_EXT = re.compile(r"\.(png|jpe?g|tiff?|bmp)$", re.I)
ALLOWED_IMAGES = re.compile(r"^(apps/web/(public|src/assets)/|docs/.*screenshots?/)")
SECRET_PATTERNS = [
    re.compile(r"gh[pousr]_[A-Za-z0-9]{30,}"),
    re.compile(r"github_pat_[A-Za-z0-9_]{30,}"),
    re.compile(r"AKIA[0-9A-Z]{16}"),
    re.compile(r"AIza[0-9A-Za-z_\-]{35}"),
    re.compile(r"-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----"),
    re.compile(r"sk-[A-Za-z0-9]{32,}"),
    re.compile(r"xox[baprs]-[A-Za-z0-9-]{10,}"),
]
ENV_PATH_PATTERN = re.compile(r"/home/antigravity|/content/drive|/mnt/data|\.gemini/jetski")
RUNTIME_PREFIXES = ("apps/api/src/", "apps/api/scripts/", "apps/web/src/", "apps/web/e2e/",
                    "scripts/", "apps/api/Dockerfile", "docker-compose.yml", ".github/",
                    "apps/web/vite.config.ts", "apps/web/playwright.config.ts")
MAX_BLOB_BYTES = 2 * 1024 * 1024

failures: list[str] = []


def git(*args: str) -> str:
    return subprocess.run(["git", *args], cwd=ROOT, check=True, capture_output=True,
                          text=True).stdout


def check(name: str, ok: bool, detail: str = "") -> None:
    print(f"[{'PASS' if ok else 'FAIL'}] {name}" + (f" — {detail}" if detail and not ok else ""))
    if not ok:
        failures.append(name)


def main() -> int:
    history = "--history" in sys.argv
    tracked = [p for p in git("ls-files").splitlines() if (ROOT / p).exists()]

    missing = [f for f in ESSENTIAL_FILES if not (ROOT / f).is_file()]
    check("essential files present", not missing, ", ".join(missing))
    missing_dirs = [d for d in DIRS if not (ROOT / d).is_dir()]
    check("required directories present", not missing_dirs, ", ".join(missing_dirs))

    bad = [p for p in tracked if FORBIDDEN_NAME.search(p) and not p.endswith(".env.example")]
    check("no forbidden tracked files", not bad, ", ".join(bad[:10]))
    imgs = [p for p in tracked if IMAGE_EXT.search(p) and not ALLOWED_IMAGES.match(p)]
    check("no dataset/user images tracked", not imgs, ", ".join(imgs[:10]))
    check("model checkpoint absent from Git",
          not any(p.endswith((".pth", ".pt", ".ckpt")) for p in tracked))
    big = [p for p in tracked if (ROOT / p).stat().st_size > MAX_BLOB_BYTES
           and not p.endswith(("pnpm-lock.yaml", "uv.lock", "openapi.json"))]
    check("no large tracked files (>2MB)", not big, ", ".join(big))

    for rel, names in ENV_VARS.items():
        text = (ROOT / rel).read_text(encoding="utf-8") if (ROOT / rel).is_file() else ""
        absent = [n for n in names if n not in text]
        check(f"{rel} defines required variables", not absent, ", ".join(absent))

    readme = (ROOT / "README.md").read_text(encoding="utf-8") if (ROOT / "README.md").is_file() else ""
    lacking = [s for s in README_SECTIONS if s.lower() not in readme.lower()]
    check("README required sections", not lacking, ", ".join(lacking))

    checksum = (ROOT / "models/MODEL_CHECKSUM.sha256")
    check("model checksum recorded",
          checksum.is_file() and "fb31649387dcaf56cad9d8a9f007febcc786e24a299d8714fd3e78ae680cce0a"
          in checksum.read_text())

    path_hits, secret_hits = [], []
    for p in tracked:
        fp = ROOT / p
        if fp.stat().st_size > 1_000_000 or IMAGE_EXT.search(p) or p.endswith(
                ("lock", "pnpm-lock.yaml", ".woff2")):
            continue
        try:
            text = fp.read_text(encoding="utf-8")
        except (UnicodeDecodeError, OSError):
            continue
        if p != "scripts/verify_repository.py" and p.startswith(RUNTIME_PREFIXES) and ENV_PATH_PATTERN.search(text):
            path_hits.append(p)
        if p != "scripts/verify_repository.py" and any(pt.search(text) for pt in SECRET_PATTERNS):
            secret_hits.append(p)
    check("no environment-specific paths in runtime code", not path_hits, ", ".join(path_hits))
    check("no secrets detected in tracked files", not secret_hits, ", ".join(secret_hits))

    if history:
        names = git("log", "--all", "--name-only", "--pretty=format:").splitlines()
        hist_bad = sorted({n for n in names if n and FORBIDDEN_NAME.search(n)
                           and not n.endswith(".env.example")})
        check("no forbidden files in full history", not hist_bad, ", ".join(hist_bad[:10]))
        revs = git("rev-list", "--objects", "--all")
        hist_img = sorted({line.split(" ", 1)[1] for line in revs.splitlines() if " " in line
                           and IMAGE_EXT.search(line) and not ALLOWED_IMAGES.match(line.split(" ", 1)[1])})
        check("no dataset images in full history", not hist_img, ", ".join(hist_img[:10]))

    print(f"\n{'ALL CHECKS PASSED' if not failures else 'FAILED: ' + ', '.join(failures)}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
