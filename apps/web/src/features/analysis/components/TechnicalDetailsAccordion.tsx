import { ChevronDown, Cpu } from "lucide-react";
import { useState } from "react";
import { BdiValue } from "@/components/common/BdiValue";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { DR_CLASSES, MODEL_CONFIG } from "@/config/model";
import type { AnalysisResponse } from "@/features/analysis/types/analysis";
import { cn } from "@/lib/cn";
import { formatMetricFourDecimals, formatProbabilityPercent } from "@/lib/formatters";

export interface TechnicalDetailsAccordionProps {
  result: AnalysisResponse;
}

export function TechnicalDetailsAccordion({ result }: TechnicalDetailsAccordionProps) {
  const [open, setOpen] = useState(false);

  const metaRows = [
    { label: "معرّف التحليل", value: result.analysisId, mono: true },
    { label: "إصدار النموذج", value: result.modelVersion, mono: true },
    { label: "المعمارية", value: MODEL_CONFIG.architecture, mono: false },
    {
      label: "بصمة نقطة الحفظ (Checkpoint Hash)",
      value: result.checkpointHash ?? MODEL_CONFIG.checkpointHashPlaceholder,
      mono: true,
    },
    { label: "إصدار المعالجة الأولية", value: result.preprocessingVersion, mono: true },
    {
      label: "درجة حرارة المعايرة (Temperature)",
      value: formatMetricFourDecimals(
        result.calibrationTemperature ?? MODEL_CONFIG.calibrationTemperature,
      ),
      mono: true,
    },
    {
      label: "طبقة هدف Grad-CAM",
      value: result.gradcamTargetLayer ?? MODEL_CONFIG.gradcamTargetLayer,
      mono: true,
    },
    {
      label: "حالة المعايرة",
      value: result.calibrationApplied
        ? "مطبّقة (Temperature Scaling)"
        : "غير مطبّقة (Raw Softmax)",
      mono: false,
    },
  ];

  return (
    <Card>
      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="flex w-full items-center justify-between gap-3 p-5 sm:p-6 text-right transition-colors hover:bg-surface/60 rounded-xl focus-visible:outline-2 focus-visible:outline-ring"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface border border-border text-primary">
                <Cpu className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm sm:text-base font-semibold text-foreground">
                  التفاصيل التقنية ومعايرة الاحتمالات
                </p>
                <p className="text-xs text-muted-foreground">
                  إصدار النموذج، درجة حرارة المعايرة (<BdiValue numeric>0.9135</BdiValue>)، طبقة{" "}
                  <BdiValue>features[-1]</BdiValue>، والفرق بين الاحتمالات الخام والمعايرة.
                </p>
              </div>
            </div>
            <ChevronDown
              className={cn(
                "h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200",
                open ? "rotate-180" : "",
              )}
              aria-hidden="true"
            />
          </button>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <CardContent className="space-y-5 border-t border-border-subtle pt-5">
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {metaRows.map((row) => (
                <div
                  key={row.label}
                  className="rounded-xl border border-border-subtle bg-surface p-3"
                >
                  <dt className="text-[11px] font-medium text-muted-foreground">{row.label}</dt>
                  <dd className="mt-1 break-all text-xs sm:text-sm font-semibold text-foreground">
                    <BdiValue numeric={row.mono} className={row.mono ? "font-mono text-xs" : ""}>
                      {row.value}
                    </BdiValue>
                  </dd>
                </div>
              ))}
            </dl>

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  التمييز بين الاحتمالات الخام والمعايرة
                </h3>
                <Badge variant="outline">
                  <BdiValue>T = {formatMetricFourDecimals(result.calibrationTemperature ?? MODEL_CONFIG.calibrationTemperature)}</BdiValue>
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                يُطبَّق <BdiValue>Temperature Scaling</BdiValue> بقسمة قيم{" "}
                <BdiValue>logits</BdiValue> على معامل الحرارة قبل <BdiValue>Softmax</BdiValue>{" "}
                لتحسين مواءمة الثقة دون تغيير ترتيب الفئة الأعلى.
              </p>

              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full min-w-[440px] border-collapse text-right text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-border bg-surface text-muted-foreground">
                      <th scope="col" className="px-3.5 py-2.5 font-semibold">الفئة</th>
                      <th scope="col" className="px-3.5 py-2.5 font-semibold">الاحتمال الخام</th>
                      <th scope="col" className="px-3.5 py-2.5 font-semibold">الاحتمال المعاير</th>
                      <th scope="col" className="px-3.5 py-2.5 font-semibold">الفرق</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DR_CLASSES.map((cls) => {
                      const rawP = result.rawProbabilities[cls.index] ?? 0;
                      const calP = result.calibratedProbabilities[cls.index] ?? 0;
                      const diffPct = (calP - rawP) * 100;
                      const diffStr = `${diffPct >= 0 ? "+" : ""}${diffPct.toFixed(1)}%`;
                      return (
                        <tr
                          key={cls.code}
                          className="border-b border-border-subtle last:border-b-0 odd:bg-card even:bg-surface-subtle/50"
                        >
                          <td className="px-3.5 py-2.5">
                            <span className="font-medium text-foreground">{cls.shortArabicLabel}</span>{" "}
                            <BdiValue className="font-mono text-xs text-muted-foreground">
                              ({cls.code})
                            </BdiValue>
                          </td>
                          <td className="px-3.5 py-2.5">
                            <BdiValue numeric>{formatProbabilityPercent(rawP)}</BdiValue>
                          </td>
                          <td className="px-3.5 py-2.5 font-semibold text-foreground">
                            <BdiValue numeric>{formatProbabilityPercent(calP)}</BdiValue>
                          </td>
                          <td className="px-3.5 py-2.5 text-muted-foreground">
                            <BdiValue numeric>{diffStr}</BdiValue>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
