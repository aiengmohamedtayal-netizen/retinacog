# Model Card — RetinaCog EfficientNet-B0

> **Experimental academic model. Not a medical device. Not for diagnosis or clinical decisions.**

| Item | Value |
| --- | --- |
| Architecture | EfficientNet-B0 (5-class head) |
| Checkpoint | Stage B, epoch 19, float32, format `retinacog-phase03-1` |
| File size / SHA-256 | 41,720,277 bytes / `fb31649387dcaf56cad9d8a9f007febcc786e24a299d8714fd3e78ae680cce0a` |
| Classes | 0 No_DR, 1 Mild, 2 Moderate, 3 Severe, 4 Proliferate_DR |
| Calibration | Temperature scaling, T = 0.9135 |
| Review policy | Flag for human review if confidence < 0.40 OR normalized entropy > 0.45 |
| Explainability | Grad-CAM on `features[-1]` |
| Internal test (APTOS split) | accuracy 0.7678 (400/521) |
| External (IDRiD) | accuracy ≈ 0.4535 (234/516) — **domain shift** |

## Intended use
Teaching and research demonstration of uncertainty-aware retinal image classification.

## Out of scope
Clinical screening, diagnosis, triage, treatment decisions, or any use on real patients.

## Limitations
Performance drops sharply on out-of-distribution images (see external result). Calibrated
probabilities are estimates, not guarantees. Grad-CAM highlights are model attention, not lesions.

The checkpoint is **not stored in Git**; see `docs/handoff/MODEL_SETUP.md`.
More detail: `reports/model_card.md`, `reports/internal_accuracy_reconciliation.md`, `models/MODEL_METADATA.json`.
