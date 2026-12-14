# Data Card

RetinaCog stores **no datasets** in Git (see `.gitignore` and `scripts/verify_repository.py`).

| Dataset | Role | Notes |
| --- | --- | --- |
| APTOS 2019 Blindness Detection (Kaggle) | Training / validation / internal test | 5 classes: 0 No_DR, 1 Mild, 2 Moderate, 3 Severe, 4 Proliferate_DR. Leakage check passed (`ml/config/leakage_check_report.json`). |
| IDRiD (disease grading) | External evaluation only | Different camera/population → strong domain shift: ≈0.4535 accuracy (234/516). Never used for training. |

Tracked lightweight artifacts: `ml/config/class_mapping.json`, `class_weights.json`,
`split_summary.json`, `leakage_check_report.json`.

To reproduce, download the datasets from their original providers, accept their licenses,
and keep them under the git-ignored `data/` directory. Fundus images may be sensitive;
never commit them. See `docs/ml-provenance.md` and `PRIVACY.md`.
