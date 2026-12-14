# RetinaCog Component Inventory

## 1. UI Primitives (`src/components/ui/`)

| Component | Backing Primitive | Purpose |
| :--- | :--- | :--- |
| `Button` | `@radix-ui/react-slot`, CVA | Accessible actions (`default`, `secondary`, `outline`, `ghost`, `subtle`, `destructive`) with ≥40–44px touch targets |
| `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` | Semantic HTML | Calm surface container adapting `.retinacog-card` |
| `Badge` | CVA | Status labels (`default`, `secondary`, `outline`, `info`, `warning`, `destructive`, `success`, `accent`) |
| `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent` | `@radix-ui/react-tabs` | RTL-configured tab switching (Grad-CAM comparison modes) |
| `Dialog` family | `@radix-ui/react-dialog` | Desktop modal with focus trap and Escape dismissal |
| `Drawer` family | `vaul` | Mobile bottom sheet with drag handle and safe-area padding |
| `ResponsiveModal` | `Dialog` + `Drawer` + `useIsMobile` | Renders Dialog on desktop (`>= 768px`) and Drawer on narrow viewports |
| `Collapsible` family | `@radix-ui/react-collapsible` | Expandable Technical Details section |
| `Tooltip` family | `@radix-ui/react-tooltip` | Accessible hover/focus tooltips |
| `Skeleton` | Semantic HTML | Reduced-motion-safe loading placeholders |
| `Progress` | ARIA `progressbar` | Upload/processing progress & confidence/entropy gauges |
| `Separator` | `@radix-ui/react-separator` | Subtle hairline dividers |
| `Alert`, `AlertTitle`, `AlertDescription` | CVA | Semantic alert blocks |

---

## 2. Layout Shell (`src/components/layout/`)

| Component | Role |
| :--- | :--- |
| `AppShell` | Main RTL layout container with skip link, desktop sidebar offset, sticky header, and mobile bottom bar |
| `Sidebar` | Fixed `260px` right RTL sidebar with logo, grouped nav, `ModelStatusIndicator`, compact disclaimer, and segmented `ThemeToggle` |
| `TopHeader` | Sticky header showing active route title/subtitle, `DemoModeBadge`, quick Analyze CTA, and `ThemeToggle` |
| `MobileBottomNav` | Fixed mobile bottom bar with central elevated Analyze CTA and "المزيد" sheet trigger |
| `MobileMoreSheet` | Vaul bottom sheet holding secondary routes, status, theme controls, and disclaimer |
| `NavIcon` | Centralized Lucide icon resolver for navigation items |

---

## 3. Common & Brand Components (`src/components/common/`)

| Component | Role |
| :--- | :--- |
| `RetinaCogLogo` | Original adaptive SVG symbol & wordmark (full + compact), no medical cross |
| `ThemeToggle` | Accessible Dark / Light / System mode control (`segmented` or cycle `button`) |
| `BdiValue` | `<bdi dir="ltr">` isolation wrapper for metrics, labels, filenames, and hashes |
| `AcademicDisclaimerBanner` | Prominent non-clinical academic disclaimer (full and sidebar-compact modes) |
| `ErrorBoundary` | Arabic user-safe React error boundary hiding raw stack traces |

---

## 4. Feedback & State Components (`src/components/feedback/`)

| Component | Role |
| :--- | :--- |
| `PageSkeleton` / `CardSkeleton` | Standardized loading skeletons |
| `AnalysisProgressCard` | `aria-live="polite"` two-stage uploading/processing progress feedback |
| `EmptyState` | Structured empty state container |
| `ErrorState` | Recoverable error block with error code badge, retry, and replace-image actions |
| `InlineWarning` | Inline warning, informational note, or technical warning |
| `ReviewStatusBanner` | Implements `REVIEW_REQUIRED` (amber + icon + all reasons), `NO_REVIEW_FLAG` (calm blue/teal, never green/healthy), `EXPLANATION_UNAVAILABLE`, and `ANALYSIS_FAILED` |
| `ApiUnavailableBanner` | Backend API unreachable notification with recheck action |
| `DemoModeBadge` | Persistent `"بيانات تجريبية للواجهة"` mock-mode badge |

---

## 5. Feature Modules (`src/features/`)

| Feature | Component / Hook | Responsibility |
| :--- | :--- | :--- |
| `analysis` | `ImageDropZone` | Keyboard-accessible drag-and-drop & file picker with validation, local preview, replace/remove, and privacy note |
| `analysis` | `ResultSummaryHeader` | Predicted Arabic + standard class label, calibrated confidence, entropy, calibration badge |
| `analysis` | `ProbabilityDistributionChart` | Recharts 5-class horizontal bar chart + accessible structured rows + screen-reader summary |
| `analysis` | `UncertaintyPanel` | Confidence (threshold `0.40`) & Normalized Entropy (threshold `0.45`) comparison and review rationale |
| `analysis` | `TechnicalDetailsAccordion` | Collapsed technical metadata (version, `0.9135` temperature, `features[-1]`, raw vs calibrated table) |
| `analysis` | `AnalysisResultWorkspace` | Composes the full result view with post-analysis focus target |
| `explainability` | `GradCamComparisonViewer` | Tabs (`الصورة الأصلية` / `Grad-CAM` / `مقارنة`), overlay/heatmap switch, ResponsiveModal full-size viewer, and non-lesion-detection notice |
| `model-info` | `ModelSpecsGrid` | Verified `EfficientNet-B0` specifications, internal accuracy (`0.7678 = 400/521`, `float32`), and review thresholds |
| `model-info` | `DomainShiftNotice` | Verified External `IDRiD` (~45%) and Phase 04 Moderate-to-No_DR (`98/168`) breakdown chart |
| `system-status` | `ModelStatusIndicator` | Live service health indicator (`mock_ready`, `online`, `offline`) |
