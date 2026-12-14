# Model card - RetinaCog EfficientNet-B0 (Phase 04)

## Model details

- Architecture: EfficientNet-B0 (torchvision, ImageNet `IMAGENET1K_V1`), Dropout 0.2 + Linear(1280, 5), 4,013,953 parameters
- Input: 3x224x224 RGB fundus image, ImageNet mean/std normalisation
- Output: five raw logits for ICDR grades 0 No_DR, 1 Mild, 2 Moderate, 3 Severe, 4 Proliferate_DR (softmax probabilities; temperature-scaled variant available)
- Selected checkpoint: `stage_b_best.pth` (validation macro F1 0.5725)
- Temperature: 0.9135 (fitted on validation only)

## Intended use

- Course project (AI315 Computational Cognitive Science) research and demonstration of transfer learning for diabetic retinopathy severity grading.
- Offline analysis of 224x224 fundus photographs with a fixed preprocessing pipeline.
- Serving as the frozen model that a later phase may explain (Grad-CAM) or wrap in a review interface.

## Prohibited use

- **Not a medical device.** No clinical diagnosis, triage, screening decision, treatment decision or patient communication may rely on this model.
- Not validated on any population, camera or grading protocol other than the datasets listed below; not validated for children, for non-diabetic retinopathy or for lesion-level questions.
- Do not use to replace, delay or contradict an ophthalmologist or a certified screening programme.

## Training data

- APTOS 2019 diabetic retinopathy grading (processed to 224x224 PNG in Phase 02).
- Frozen Phase 02 splits: train 2422, validation 521, internal test 521, group- and duplicate-isolated across splits.
- External evaluation: IDRiD disease grading (516 images, keyed on src_path because image_id values repeat).
- Class weights computed from the training split only: No_DR 0.3875, Mild 2.0701, Moderate 0.7569, Severe 4.2122, Proliferate_DR 2.6470.

## Measured performance

Every number below names its dataset, split, metric and evaluation stage.

- **Internal**: APTOS 2019, frozen internal test split (521 images), EfficientNet-B0 stage B epoch 19,
  float32 inference, temperature 0.9135 applied, measured in the Phase 05 evaluation stage and
  re-established by the float32 reproduction in `10_repository_preflight`.
- **External**: IDRiD disease grading (516 images), external test split, Phase 04 evaluation stage,
  same checkpoint, no recalibration on external data.
- Internal numbers here are the authoritative values from
  `10_repository_preflight/reports/internal_accuracy_reconciliation.md`. The Phase 04 float16 run
  reported 0.7639 for the same checkpoint and split; the two-image difference is a precision
  artefact documented there.

| metric | internal test (APTOS, 521) | IDRiD external (516) |
| --- | --- | --- |
| accuracy | 0.7678 (400/521) | 0.4535 (234/516) |
| balanced_accuracy | 0.6240 | 0.3413 |
| macro_precision | 0.5971 | 0.3540 |
| macro_recall | 0.6240 | 0.3413 |
| macro_f1 | 0.5917 | 0.3081 |
| weighted_f1 | 0.7651 | 0.3906 |
| quadratic_weighted_kappa | 0.7947 | 0.5176 |
| ROC-AUC (macro OvR) | 0.9151 | 0.7018 |
| Brier | 0.3349 | 0.7048 |
| ECE | 0.0556 | 0.1397 |
| n | 521 | 516 |

### Per-class recall

| class | internal recall | external recall | internal support | external support |
| --- | --- | --- | --- | --- |
| No_DR | 0.9813 | 0.9524 | 268 | 168 |
| Mild | 0.7200 | 0.0400 | 50 | 25 |
| Moderate | 0.5435 | 0.1548 | 138 | 168 |
| Severe | 0.6000 | 0.3978 | 25 | 93 |
| Proliferate_DR | 0.2750 | 0.1613 | 40 | 62 |

## Limitations

- Small, imbalanced data: Severe (115 training images) and Proliferate_DR (183) are rare, so their recall is the weakest part of the model.
- The external IDRiD drop is domain shift (different camera, grading and class balance), not a bug; it is the honest generalisation estimate.
- Internal test accuracy is 0.7678 (400/521) on the frozen APTOS internal test split and 0.4535
  (234/516) on the IDRiD external test set. Neither is a clinical accuracy. The internal split shares
  a source with training, so it measures in-distribution performance only.
  [Corrected 2026-12-14: this line previously claimed accuracy above 0.85 on the internal split.
  No measured number in the project supports that value. See
  `10_repository_preflight/reports/performance_claims_audit.csv`.
- Calibrated probabilities are calibrated on validation data only and are not clinically meaningful risk scores.
- Verification: PASS (CPU and GPU inference, five logits, probabilities summing to one, Grad-CAM hook compatible, reproducible).

## Ethical and safety notes

- False negatives on Severe/Proliferate_DR are the most harmful error type; the error analysis reports them explicitly.
- No demographic attributes are used; no fairness audit across ethnicity, camera or site was possible with these datasets.
- Any deployment would require prospective validation, regulatory review and a human in the loop.
