# RetinaCog Design Token Documentation

All visual styling in **RetinaCog** is driven by semantic CSS Custom Properties defined in [`src/styles/globals.css`](../src/styles/globals.css) and mapped into Tailwind CSS v4 via `@theme inline`.

Page components do **not** use hard-coded color hex values and do **not** rely on `!important` light-mode override layers.

---

## 1. Semantic Color Tokens

| Token | Dark Theme (Default) | Light Theme | Role |
| :--- | :--- | :--- | :--- |
| `--background` | `#0f1419` | `#f6f5f0` | Primary workspace canvas (charcoal-navy / warm off-white) |
| `--foreground` | `#edf1f3` | `#1b242b` | Primary text |
| `--surface` | `#141b22` | `#eeede7` | Recessed panels, inputs, muted wells |
| `--surface-subtle` | `#11171d` | `#f2f1ec` | Soft inner backgrounds (chart containers, hints) |
| `--surface-elevated` | `#18212a` | `#ffffff` | Fixed sidebar, sticky top header, mobile bottom navigation |
| `--card` | `#151d25` | `#ffffff` | Primary content cards (`.retinacog-card`) |
| `--popover` | `#1b2530` | `#ffffff` | Dialogs, Vaul mobile drawers, chart tooltips |
| `--primary` | `#34b8af` | `#0f766e` | Primary clinical-academic teal accent |
| `--primary-foreground` | `#061e1d` | `#ffffff` | Foreground on primary buttons (WCAG AA/AAA contrast) |
| `--secondary` | `#1e2b36` | `#e4ecec` | Desaturated cyan-slate secondary surfaces |
| `--secondary-foreground` | `#d2e4e6` | `#173437` | Foreground on secondary surfaces |
| `--muted` | `#1c2630` | `#eae9e2` | Skeletons and inactive tracks |
| `--muted-foreground` | `#96a7b6` | `#505e6b` | Secondary descriptive copy |
| `--accent` | `#163036` | `#e1f0ee` | Active navigation item & selected chip surface |
| `--accent-foreground` | `#8ce0da` | `#0b5852` | Active navigation text and icons |
| `--info` / `--info-soft` / `--info-text` | `#4b89c8` / `rgba(75,137,200,0.16)` / `#92c3f4` | `#235f96` / `#e6f0fa` / `#194874` | Informational banners & `NO_REVIEW_FLAG` (never green "healthy") |
| `--warning` / `--warning-soft` / `--warning-text` | `#d89f38` / `rgba(216,159,56,0.15)` / `#f0c674` | `#b0650c` / `#fcf1dd` / `#7a4506` | `REVIEW_REQUIRED`, domain shift & academic disclaimers |
| `--destructive` / `--destructive-soft` / `--destructive-text` | `#b94242` / `rgba(185,66,66,0.16)` / `#f29696` | `#b43434` / `#fbeaea` / `#862121` | Validation errors & recoverable API errors |
| `--success` / `--success-soft` / `--success-text` | `#349a74` / `rgba(52,154,116,0.14)` / `#7bd6b3` | `#1f7a57` / `#e3f3ec` / `#155c40` | Neutral process completion feedback (never medical safety) |
| `--border` | `rgba(216,232,238,0.12)` | `#dbd9d0` | Standard 1px hairline dividers and card edges |
| `--border-subtle` | `rgba(216,232,238,0.07)` | `#e9e7df` | Subtle inner separators |
| `--ring` | `#5ed4cc` | `#0f766e` | Accessible `:focus-visible` outline |

---

## 2. Chart & Data Visualization Tokens

| Token | Dark Theme | Light Theme | Usage |
| :--- | :--- | :--- | :--- |
| `--chart-primary` | `#34b8af` | `#0f766e` | Predicted class probability bar emphasis |
| `--chart-secondary` | `#639ed4` | `#2c6ca3` | Non-predicted class probability bars |
| `--chart-warning` | `#e2ad4d` | `#b56a0f` | Domain shift / Moderate-to-No_DR confusion highlight |
| `--chart-axis` | `#91a4b4` | `#586673` | Axis ticks and chart scale labels |

---

## 3. Typography, Direction & Bidi Isolation

- **HTML Root**: `<html lang="ar" dir="rtl">`
- **Typeface**: `IBM Plex Sans Arabic` (weights `400`, `500`, `600`, `700`)
- **Metric Isolation**: `.metric-value` applies `direction: ltr; unicode-bidi: isolate; font-variant-numeric: tabular-nums lining-nums;` via `<BdiValue numeric>` so percentages, thresholds, entropy scores, filenames, and class labels (`No_DR` .. `Proliferate_DR`) never reverse under RTL.

---

## 4. Layout Proportions & Radii

Adapted structurally from the reference workspace architecture:
- **Desktop Sidebar (`>= 1024px`)**: Fixed right (`right-0`), `260px` width.
- **Sticky Top Header**: `72px` desktop (`68px` mobile).
- **Readable Main Width**: `max-w-[1360px]`, with `pb-28` on mobile so bottom navigation never obscures content.
- **Mobile Bottom Navigation (`< 1024px`)**: Fixed bottom `72px` + `env(safe-area-inset-bottom)` with central raised `56×56px` Analyze action.
- **Corner Radii**: `--radius-sm: 8px`, `--radius-md: 12px`, `--radius-lg: 14px`, `--radius-xl: 16px`.
- **Reduced Motion**: Global `@media (prefers-reduced-motion: reduce)` rule disables non-essential motion/transitions.
