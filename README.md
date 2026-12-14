# RetinaCog

**AI315 — Computational Cognitive Science**

RetinaCog is an experimental Arabic-first, RTL-first academic platform for retinal fundus image classification across five diabetic-retinopathy severity classes (`No_DR`, `Mild`, `Moderate`, `Severe`, `Proliferate_DR`), paired with calibrated uncertainty estimation, `Grad-CAM` spatial explainability, and `Human-in-the-Loop` review thresholds.

> **Non-Clinical Academic Disclaimer**: RetinaCog is an educational and research prototype only. It is **not** clinically validated, does **not** provide medical diagnoses, and does **not** replace examination by an ophthalmologist.

---

## Repository Structure

```text
retinacog/
├── apps/
│   └── web/            # Phase 06 React + TypeScript RTL frontend
├── package.json        # Workspace scripts
├── pnpm-workspace.yaml
└── .gitignore
```

---

## Verified Reference Model Metrics (`apps/web/src/config/model.ts`)

- **Model**: `EfficientNet-B0`
- **Input**: `RGB 224×224`
- **Classes**: `5` (`No_DR`, `Mild`, `Moderate`, `Severe`, `Proliferate_DR`)
- **Training**: Transfer Learning + Fine-Tuning (`Stage B`, Epoch `19`)
- **Validation Macro F1**: `0.5725`
- **Internal Test Accuracy**: `0.7678` (`400/521`, evaluation precision: `float32`)
- **Calibration**: Temperature Scaling (`T = 0.9135`)
- **Review Policy Thresholds**: Confidence `< 0.40` or Normalized Entropy `> 0.45`
- **Grad-CAM Target Layer**: `features[-1]`
- **External Test (`IDRiD`)**: Approximately `45%` accuracy (known limitation: **Domain Shift**; `98/168` `Moderate` cases predicted as `No_DR` in Phase 04)

---

## Workspace Commands

```bash
pnpm install        # Install workspace dependencies
pnpm dev            # Run apps/web Vite dev server
pnpm typecheck      # Strict TypeScript check (tsc --noEmit)
pnpm lint           # ESLint v9 check (--max-warnings 0)
pnpm test           # Run Vitest + React Testing Library + axe-core tests
pnpm build          # Typecheck + production bundle
pnpm test:e2e       # Run Playwright E2E, WCAG 2.2 AA contrast, and responsive checks
```

See [`apps/web/README.md`](apps/web/README.md) and [`apps/web/docs/api-contract.md`](apps/web/docs/api-contract.md) for frontend architecture and future FastAPI integration details.
