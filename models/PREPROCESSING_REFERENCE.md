# Preprocessing reference for best_model.pth

The model expects exactly what Phase 02 produced. Do not re-derive it.

| Step | Value |
| --- | --- |
| Input | RGB fundus image, resized to 224x224 |
| Normalisation | ImageNet mean [0.485, 0.456, 0.406], std [0.229, 0.224, 0.225] |
| Channels | 3 (RGB), float32, NCHW |
| Class order | 0 No_DR, 1 Mild, 2 Moderate, 3 Severe, 4 Proliferate_DR |
| Inference precision for the official numbers | float32 |

Authoritative files:

- Class mapping: `08_final_model/CLASS_MAPPING.json` (identical to
  `04_preprocessing/analysis/class_mapping.json`, sha256 `d48730da59bc9af32f0362b515c769c83a17938f51fc8f5a3785d5fa0c32d91b`).
- Preprocessing configuration: `04_preprocessing/configs/phase02_config.json`.
- Code that applies it: `04_preprocessing/src/retinacog_data.py` and `retinacog_torch.py`.
- Split manifests the checkpoint was trained against:
  `04_preprocessing/manifests/train_manifest.csv`, `validation_manifest.csv`.
- Calibration: temperature 0.9135 applied to logits before softmax
  (`06_model_training/calibration/temperature.json`).

Reproducibility note: the checkpoint records `manifest_hash`
`14c401ab0a7089fb45a479578dd842efea398de0ede3d312fad3e541f57bb4a5` over the four manifests.
If a manifest hash does not match, the model is being fed a different split.
