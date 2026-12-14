# Internal test accuracy reconciliation - RetinaCog

Audit date: 14 December 2026. Prepared by the repository preflight pass (`10_repository_preflight`).
Scope: the disagreement between Phase 04 (0.7639) and Phase 05 (0.7678) for the same checkpoint,
the same 521-image internal test manifest and the same class mapping. Read-only with respect to
every Phase 01-05 file: nothing in `06_preprocessing`, `07_model_development`, `08_model_training`
or `09_cognitive_intelligence` was edited, moved or re-run.

## 1. Verdict

**Cause: the numeric precision of the inference pass, not the data, the checkpoint or the labels.**

- Phase 04 evaluated the internal test split on CUDA under float16 autocast.
- Phase 05 evaluated the same split in float32 on CPU.
- Float16 rounding moves logits by roughly 1e-2. Two images sit on a knife edge in float32
  (top-2 margins 0.00049 and 0.00008), and those two are exactly the two that change. Both move
  onto the correct class under float32, which is why Phase 05 is two images higher.

**Adopted authoritative internal test accuracy: 0.7678 (400/521).**
Source: this audit's float32 CPU reproduction, which is identical to the Phase 05 engine run and
reproduces it to within 6.2e-6 in logits. Carried by
`reports/authoritative_internal_predictions.csv` (all 521 images).

**Phase 04's 0.7639 is the number that is wrong**, and it is wrong only in the sense that it was
measured under a reduced-precision path that Phase 04 never declared for the reported metric. The
model, the split and the labels are identical. The float16 value is not discarded: it is recorded
here as a precision sensitivity of 2 images, 0.38 percentage points.

The adopted number is the higher one, but that is incidental. It was adopted because it reproduces
bit-for-bit from the same checkpoint and manifest in the documented float32 path and because the
artifact that carries it is complete for all 521 images. See section 8 for the reasoning against
the alternative reading.

## 2. Which predictions file each phase used

| Phase | File | Rows on Drive | Notes |
| --- | --- | --- | --- |
| 04 | `08_model_training/predictions/internal_test_predictions.csv` | 521 | Written by `src/phase04/evaluation.py :: evaluate_split()` through `per_image_frame()`. Complete: one row per manifest row, in manifest order, with ground truth, predicted class, confidence, the six-decimal calibrated class probabilities, temperature and checkpoint name. **No raw logits are stored.** |
| 05 | `09_cognitive_intelligence/metrics/test_predictions.csv` | 435 complete + 1 corrupt | Written by `src/pipeline_data.py :: run_split()`. The Drive copy is **truncated mid-row** and ends with a literal `[truncated]` marker, so 86 of 521 per-image records are missing. The summary metrics in `phase05_run_summary.json` and `split_prediction_summary.json` do cover all 521. |

Phase 05's `reports/test_report.md` claims the internal test predictions were "byte-identical CSV,
accuracy 0.7678 in both" - the metric reproduces, but the CSV on Drive is not a complete artifact.

## 3. Image ids, ordering and ground truth

- Image ids in Phase 04's file: 521 of 521.
- Image ids complete in Phase 05's file: 435 of 521.
- Present in Phase 04 and absent from Phase 05: **86** - all 40 Proliferate_DR, all 25 Severe and
  21 Moderate images. That is exactly the class-ordered tail of the manifest, consistent with a
  truncated write, not with a different image set.
- Present in Phase 05 and absent from Phase 04: 0.
- Ordering: both files follow `test_manifest.csv` row order (class-grouped, No_DR first). Phase 04's
  `row_index` 0..520 matches the manifest sequence exactly; Phase 05 is a truncation of that same
  order. **No ordering difference.**
- Ground-truth differences: **0**. Ground truth agrees on every one of the 435 common rows, and both
  confusion matrices have identical per-class support (268 / 50 / 138 / 25 / 40).

## 4. Predicted classes and probabilities

- Predicted-class differences between the two phases: **2 images**.

| image_id | ground truth | Phase 04 | Phase 04 margin | float32 | float32 top-2 margin |
| --- | --- | --- | --- | --- | --- |
| `66bae1ba227f` | Moderate | Mild (0.3293) | 0.004285 | **Moderate** (0.3270) | 0.000490 |
| `c1799a6f5c65` | Proliferate_DR | Moderate (0.3751) | 0.006362 | **Proliferate_DR** (0.3721) | 0.000078 |

Both are three-way confusions among Moderate, Mild and Proliferate_DR at confidence 0.32-0.38, and
both flip onto the true class under float32.

- Calibrated-probability differences over the 435 common images: median 1.2e-7, maximum 1.2e-6
  between this audit and Phase 05; median 9.1e-4 and maximum 1.6e-2 between Phase 04 and float32.
- Raw-logit differences: Phase 04 stores no logits, so its logits were reconstructed as `T*ln(p)` and
  compared with Phase 05's stored logits after removing the per-image additive constant that softmax
  ignores. Median difference 1.4e-3, maximum 0.0135. This audit against Phase 05: median 1.4e-6,
  maximum 6.2e-6.

## 5. Raw versus calibrated predictions

Both phases compute the reported accuracy from the argmax of the **temperature-scaled** probabilities,
and both are unaffected by that choice:

- Phase 04 `internal_test_metrics.json` records `uncalibrated.accuracy = 0.763915547024952`, identical
  to the calibrated accuracy, with the note that argmax is invariant before and after scaling.
- Phase 05: argmax of the raw softmax equals argmax of the calibrated softmax for all 435 complete
  rows. Dividing every logit by a positive scalar cannot reorder them, so this holds for all 521.
- **Calibration changed the argmax of 0 images in either phase.** The reconciliation is therefore not
  a calibration artefact.

## 6. Preprocessing, checkpoint, manifest, eval mode, stochasticity

| Check | Phase 04 | Phase 05 | Same? |
| --- | --- | --- | --- |
| Preprocessing | Phase 02 `eval_transforms()` = ToTensor + ImageNet normalisation | same function, imported from Phase 02 | yes |
| Geometric branch | none | FOV crop / square pad / LANCZOS 224, fires only for non-224 inputs | not triggered: all 521 zip images are 224x224 RGB (verified) |
| Checkpoint | `best_model.pth`, sha256 `fb316493...cce0a` | same file and hash | yes, hash re-verified today by reassembling the three transfer parts |
| Manifest | `test_manifest.csv`, sha256 `d09b5c1f...c02aa` | same file and hash | yes, hash re-verified today by download |
| Class mapping | No_DR 0 ... Proliferate_DR 4, from the checkpoint | same, from the same checkpoint | yes |
| `model.eval()` | yes (`evaluation.py` lines 35, 66, 345) | yes (`cognitive_engine.py` lines 112, 259) | yes |
| Stochastic transform | none, `shuffle=False`, no augmentation | none | yes |
| Precision | **float16 autocast on CUDA** | **float32 on CPU** | **no** |

Evidence for the precision difference on Phase 04's side:

1. `08_model_training/configs/phase04.yaml` sets `mixed_precision: true` and `amp_dtype: float16`.
2. `08_model_training/src/phase04/evaluation.py :: split_logits()` wraps the forward pass in
   `torch.amp.autocast(device_type=..., enabled=torch.device(device).type == 'cuda')`, so the
   evaluation is autocast whenever it runs on a GPU.
3. `08_model_training/logs/phase04_run.log` line 149: `test: 521 images scored in 1.6s (320.7
   images/s)`. That is GPU throughput; the same 521 images take about 20 s in float32 on CPU
   (Phase 05 recorded 47.9 s on its runtime, this audit 19.9 s).
4. Phase 04's pre-flight log records `amp_forward_backward PASS` and `cuda_tensor_probe PASS`.

Phase 05's side: `metrics/engine_facts.json` records `"device": "cpu"`, `torch 2.14.1+cpu`, and the
engine's forward pass is a plain float32 call.

## 7. Independent reproduction (this audit)

The checkpoint was reassembled from its three transfer parts (41,720,277 bytes, sha256 matches), the
test images were taken from `06_preprocessing/processed_data/test/images_224.zip`, and inference was
run in float32 on CPU with torch 2.14.1+cpu, the Phase 02 eval transform, batch size 32, `eval()` and
`no_grad`.

- Accuracy: **0.7677543186180422 (400/521)**.
- Confusion matrix: `[[263,4,0,0,1],[6,36,5,1,2],[9,33,75,14,7],[0,0,5,15,5],[2,9,10,8,11]]`,
  identical to Phase 05's.
- Against Phase 05's stored logits on the 435 common images: maximum absolute difference 6.2e-6, zero
  prediction disagreements.
- A repeat float32 pass over 64 images was bit-identical, so the float32 path is deterministic here.
- A bfloat16 autocast pass (a coarser format than float16, used only to show the shape of the effect)
  produced 0.7524 and moved 8 predictions: reduced precision moves near-ties, and the coarser the
  format, the more it moves. That is consistent with float16 accounting for the 2-image gap.

## 8. Why the adopted number is not "the higher number because it is higher"

The two candidates are 398/521 and 400/521. The decision rests on three facts that are independent of
which value is larger:

1. **Reproducibility.** The float32 value reproduces from the same checkpoint, manifest and
   preprocessing on a different machine and torch build, to 6.2e-6 in logits. The float16 value
   reproduces only inside Phase 04's GPU autocast path.
2. **Declared measurement conditions.** Nothing in Phase 04 declares that the reported internal test
   metric was measured in half precision; its own metrics file reports the evaluation config as
   "Phase 02 eval_transforms, batch size 32" and says nothing about precision. Reference-precision
   float32 is the documented evaluation contract for a reported test metric.
3. **Artifact completeness.** The adopted number is carried by a per-image file covering all 521
   images. Phase 05's per-image CSV is truncated.

The alternative reading is defensible and is recorded here rather than suppressed: if the project
wants the number that a float16 GPU deployment would produce, 0.7639 is that number, and the honest
presentation is "0.7639 under float16 CUDA inference, 0.7678 under float32 CPU inference, same
checkpoint, same 521 images, 2 borderline images". What is not acceptable is quoting 0.7639 as *the*
measured internal accuracy while the reproducible float32 measurement is 0.7678, or quoting 0.7678
without the two-image caveat.

## 9. Artefacts written by this audit

| File | Contents |
| --- | --- |
| `reports/internal_accuracy_reconciliation.csv` | Per-image comparison, 521 rows: ground truth, Phase 04 prediction/confidence/probabilities/margin, Phase 05 presence and prediction, float32 logits, raw probabilities, calibrated probabilities, top-2 margin, flags |
| `reports/internal_accuracy_reconciliation.json` | The same findings as structured answers to each audit question |
| `reports/authoritative_internal_predictions.csv` | The authoritative 521-row prediction file, with checkpoint and manifest hashes and the precision used |
| `reports/internal_accuracy_reconciliation.md` | This document |

## 10. What the corrected documents must say

Every reported internal accuracy now reads as: **"0.7678 accuracy on the frozen APTOS internal test
split (521 images, 400 correct), EfficientNet-B0 stage B epoch 19, float32 inference, temperature
0.9135 applied, Phase 05 evaluation stage"**, with the float16 sensitivity of 2 images stated where
the Phase 04 number appears.
