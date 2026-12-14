# RetinaCog — Frontend UI (`apps/web/`, Phase 06)

**AI315 — Computational Cognitive Science**

RetinaCog is an Arabic-first, RTL-first academic experimental web application for exploring retinal fundus image classification across five diabetic-retinopathy severity classes (`No_DR`, `Mild`, `Moderate`, `Severe`, `Proliferate_DR`) alongside calibrated confidence, normalized predictive entropy, `Grad-CAM` spatial explainability, and `Human-in-the-Loop` review thresholds.

> **Academic & Non-Clinical Disclaimer**: RetinaCog is an experimental educational system. It is **not** clinically validated, does **not** provide medical diagnoses, and does **not** replace an ophthalmologist.

---

## Architecture Highlights

- **Stack**: React 19, TypeScript (`strict: true`), Vite 7, Tailwind CSS v4, Radix UI primitives, Vaul drawers, Lucide React icons, TanStack Query, Recharts, Sonner, React Router v7.
- **State Strategy**: TanStack Query for async/service state, React Context (`ThemeProvider`) for dark/light/system themes, and local component state for UI controls (no Redux or Zustand).
- **Arabic-First RTL + Bidi Safety**: `html lang="ar" dir="rtl"`, `IBM Plex Sans Arabic`, and `<BdiValue>` (`<bdi dir="ltr">` + tabular Latin digits) so metrics, percentages, class labels, filenames, and hashes never reverse.
- **Semantic Theme System**: Charcoal-navy calm dark default + warm off-white light theme using semantic CSS custom properties with zero hard-coded colors in page components and zero `!important` overrides.
- **Replaceable Service Boundary**: Presentation components depend only on `AnalysisService` (`MockAnalysisService` in Phase 06, `HttpAnalysisService` ready for future FastAPI endpoints `/health`, `/api/v1/model`, `/api/v1/analyze`).
- **Original Identity**: Custom SVG logo, compact mark, and favicon (dark & light variants) combining retinal optical aperture arcs with computational meridian nodes (no medical cross).

---

## Routes

| Route | View |
| :--- | :--- |
| `/` | Academic Overview, workflow preview, 5-class overview, model summary & domain-shift warning |
| `/analyze` | Retinal image upload, validation, mock scenario selector, progress feedback, and result workspace |
| `/analysis/demo` | Clearly labeled demo result workspace with deterministic fixtures (`بيانات تجريبية للواجهة`) |
| `/model` | Verified `EfficientNet-B0` specifications (`0.7678 = 400/521`, `float32`, Validation Macro F1 `0.5725`), and External `IDRiD` (`~45%`, `Domain Shift`) analysis |
| `/methodology` | 12-stage pipeline and CCS mapping (Marr's three levels, visual perception, selective attention, uncertainty, Human-in-the-Loop) |
| `/about` | AI315 academic context, 10 team placeholder slots, ethical limitations, dataset acknowledgements |
| `*` | Accessible 404 Not Found view |

---

## Scripts

```bash
pnpm install        # Install dependencies
pnpm dev            # Start Vite development server
pnpm typecheck      # Strict TypeScript verification (tsc --noEmit)
pnpm lint           # ESLint v9 verification (--max-warnings 0)
pnpm build          # Typecheck + production bundle
pnpm test           # Run Vitest + React Testing Library + axe-core checks
pnpm test:e2e       # Run Playwright E2E, WCAG 2.2 AA contrast, and 5-viewport responsive checks
```

---

## Documentation

- [Design Tokens](docs/design-tokens.md)
- [Component Inventory](docs/component-inventory.md)
- [Future FastAPI Contract & Handoff](docs/api-contract.md)
