import { CheckCircle2, Gauge, Layers, Scale } from "lucide-react";
import { BdiValue } from "@/components/common/BdiValue";
import { DemoModeBadge } from "@/components/feedback/DemoModeBadge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { AnalysisResponse } from "@/features/analysis/types/analysis";
import { formatClassLabel } from "@/features/analysis/utils/class-labels";
import { formatConfidence, formatEntropy } from "@/lib/formatters";

export interface ResultSummaryHeaderProps {
  result: AnalysisResponse;
}

export function ResultSummaryHeader({ result }: ResultSummaryHeaderProps) {
  const cls = formatClassLabel(result.predictedClassIndex);

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {result.isMockData ? <DemoModeBadge /> : null}
              <Badge variant="outline">
                الفئة رقم <BdiValue numeric>{result.predictedClassIndex}</BdiValue> من{" "}
                <BdiValue numeric>5</BdiValue>
              </Badge>
              <Badge variant={result.calibrationApplied ? "info" : "secondary"}>
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{result.calibrationApplied ? "معايرة حرارية مفعّلة" : "بدون معايرة"}</span>
              </Badge>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">التصنيف التجريبي المقدَّر</p>
              <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {result.predictedClassDisplayName}
              </h2>
              <p className="text-sm text-muted-foreground">
                التسمية القياسية للفئة:{" "}
                <BdiValue className="rounded-md border border-border bg-surface px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                  {result.predictedClassName || cls.code}
                </BdiValue>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:min-w-[380px]">
            <div className="rounded-xl border border-border-subtle bg-surface p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <Gauge className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>الثقة المعايرة</span>
              </div>
              <p className="mt-1.5 text-lg font-bold text-foreground">
                <BdiValue numeric>{formatConfidence(result.confidence)}</BdiValue>
              </p>
            </div>

            <div className="rounded-xl border border-border-subtle bg-surface p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <Scale className="h-3.5 w-3.5 text-chart-secondary" aria-hidden="true" />
                <span>الإنتروبيا المطبّعة</span>
              </div>
              <p className="mt-1.5 text-lg font-bold text-foreground">
                <BdiValue numeric>{formatEntropy(result.normalizedEntropy)}</BdiValue>
              </p>
            </div>

            <div className="col-span-2 rounded-xl border border-border-subtle bg-surface p-3.5 sm:col-span-1">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <Layers className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                <span>حالة المراجعة</span>
              </div>
              <p className="mt-1.5 text-xs font-semibold text-foreground">
                {result.reviewRequired ? "مراجعة بشرية مطلوبة" : "بدون علم مراجعة تلقائي"}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
