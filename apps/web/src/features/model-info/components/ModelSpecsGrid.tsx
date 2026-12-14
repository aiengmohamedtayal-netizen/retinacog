import { AlertCircle, CheckCircle2, Cpu, Layers, SlidersHorizontal } from "lucide-react";
import { BdiValue } from "@/components/common/BdiValue";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MODEL_CONFIG } from "@/config/model";
import {
  formatMetricFourDecimals,
  formatProbabilityPercent,
  formatThreshold,
} from "@/lib/formatters";

export function ModelSpecsGrid() {
  const verifiedSpecs = [
    {
      label: "المعمارية",
      value: MODEL_CONFIG.architecture,
      hint: "شبكة التفافية فعّالة لتصنيف الصور",
      numeric: false,
    },
    {
      label: "أبعاد الإدخال",
      value: MODEL_CONFIG.inputSpec,
      hint: "صور ملونة معاد تحجيمها ومطبّعة",
      numeric: false,
    },
    {
      label: "عدد الفئات",
      value: `${MODEL_CONFIG.classCount}`,
      suffix: " فئات",
      hint: "No_DR → Proliferate_DR (0..4)",
      numeric: true,
    },
    {
      label: "منهجية التدريب",
      value: MODEL_CONFIG.trainingApproach,
      hint: "نقل المعرفة ثم الضبط الدقيق المتدرج",
      numeric: false,
    },
    {
      label: "أفضل مرحلة ونقطة حفظ",
      value: `${MODEL_CONFIG.bestStage} · Epoch ${MODEL_CONFIG.bestEpoch}`,
      hint: "المختارة بناءً على أداء التحقق",
      numeric: false,
    },
    {
      label: "أفضل Validation Macro F1",
      value: formatMetricFourDecimals(MODEL_CONFIG.bestValidationMacroF1),
      hint: "مؤشر موثّق متوازن عبر الفئات الخمس",
      numeric: true,
    },
    {
      label: "معامل حرارة المعايرة",
      value: formatMetricFourDecimals(MODEL_CONFIG.calibrationTemperature),
      hint: "Temperature Scaling لتعديل الثقة",
      numeric: true,
    },
    {
      label: "طبقة هدف Grad-CAM",
      value: MODEL_CONFIG.gradcamTargetLayer,
      hint: "آخر طبقة استخراج ميزات مكانية",
      numeric: true,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {verifiedSpecs.map((spec) => (
          <Card key={spec.label}>
            <CardContent className="space-y-1.5 p-4 sm:p-5">
              <p className="text-xs font-medium text-muted-foreground">{spec.label}</p>
              <p className="text-base font-bold text-foreground sm:text-lg">
                <BdiValue numeric={spec.numeric}>{spec.value}</BdiValue>
                {"suffix" in spec ? spec.suffix : null}
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">{spec.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Internal vs External verified evaluation status */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-info/30">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>دقة الاختبار الداخلي (<BdiValue>Internal Test Accuracy</BdiValue>)</span>
              </CardTitle>
              <Badge variant="info">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  موثّقة · <BdiValue>{MODEL_CONFIG.internalEvaluationPrecision}</BdiValue>
                </span>
              </Badge>
            </div>
            <CardDescription>
              مؤشر مرجعي موثّق على التقسيم الداخلي المجمّد بدقة حسابية{" "}
              <BdiValue>{MODEL_CONFIG.internalEvaluationPrecision}</BdiValue> ضمن نطاق التجربة
              الأكاديمية فقط.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <span className="text-3xl font-bold text-foreground">
                <BdiValue numeric>
                  {formatMetricFourDecimals(MODEL_CONFIG.internalTestAccuracy)}
                </BdiValue>
              </span>
              <span className="text-xs sm:text-sm font-medium text-muted-foreground">
                <BdiValue numeric>
                  ({formatProbabilityPercent(MODEL_CONFIG.internalTestAccuracy)} ·{" "}
                  {MODEL_CONFIG.internalTestFraction})
                </BdiValue>
              </span>
            </div>

            <div className="rounded-xl border border-border-subtle bg-surface p-3.5 text-xs sm:text-sm text-muted-foreground leading-relaxed space-y-1.5">
              <p>
                صُنِّفت{" "}
                <BdiValue numeric className="font-semibold text-foreground">
                  {MODEL_CONFIG.internalTestCorrect}
                </BdiValue>{" "}
                عينة بشكل صحيح من أصل{" "}
                <BdiValue numeric className="font-semibold text-foreground">
                  {MODEL_CONFIG.internalTestTotal}
                </BdiValue>{" "}
                عينة في الاختبار الداخلي باستخدام دقة{" "}
                <BdiValue className="font-semibold text-foreground">
                  {MODEL_CONFIG.internalEvaluationPrecision}
                </BdiValue>
                . يظل هذا المقياس مؤشرًا أكاديميًا تجريبيًا وغير معتمد سريريًا.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Layers className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>
                المصدر المركزي للإعداد:{" "}
                <code
                  dir="ltr"
                  className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11px] text-foreground"
                >
                  apps/web/src/config/model.ts
                </code>
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-warning/35">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-warning-text" aria-hidden="true" />
                <span>دقة الاختبار الخارجي (<BdiValue>External Test · IDRiD</BdiValue>)</span>
              </CardTitle>
              <Badge variant="warning">اختبار خارجي</Badge>
            </div>
            <CardDescription>
              أداء النموذج عند اختباره على مجموعة بيانات خارجية مختلفة عن نطاق التدريب.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-foreground">
                <BdiValue numeric>~{Math.round(MODEL_CONFIG.externalIdridAccuracyApprox * 100)}%</BdiValue>
              </span>
              <span className="text-xs font-medium text-muted-foreground">
                تقريبًا على مجموعة <BdiValue>{MODEL_CONFIG.externalDatasetName}</BdiValue> (الحد
                المعروف: <BdiValue>{MODEL_CONFIG.knownLimitation}</BdiValue>)
              </span>
            </div>

            <div className="rounded-xl border border-border-subtle bg-surface p-3.5 text-xs sm:text-sm text-muted-foreground leading-relaxed space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <SlidersHorizontal className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>عتبات سياسة المراجعة التجريبية</span>
              </div>
              <p>
                تُفعَّل مراجعة <BdiValue>Human-in-the-Loop</BdiValue> عندما تقل الثقة المعايرة عن{" "}
                <BdiValue numeric className="font-semibold text-foreground">
                  {formatThreshold(MODEL_CONFIG.confidenceThreshold)}
                </BdiValue>{" "}
                أو تتجاوز الإنتروبيا المطبّعة{" "}
                <BdiValue numeric className="font-semibold text-foreground">
                  {formatThreshold(MODEL_CONFIG.entropyThreshold)}
                </BdiValue>
                .
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
