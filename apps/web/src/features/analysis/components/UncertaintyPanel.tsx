import { AlertTriangle, Gauge, Info, Scale } from "lucide-react";
import { BdiValue } from "@/components/common/BdiValue";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { AnalysisResponse } from "@/features/analysis/types/analysis";
import { buildUncertaintyExplanation } from "@/features/analysis/utils/review-policy";
import { cn } from "@/lib/cn";
import { formatConfidence, formatEntropy, formatThreshold } from "@/lib/formatters";

export interface UncertaintyPanelProps {
  result: AnalysisResponse;
}

export function UncertaintyPanel({ result }: UncertaintyPanelProps) {
  const analysis = buildUncertaintyExplanation(result);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>لوحة عدم اليقين وسياسة المراجعة</CardTitle>
            <CardDescription>
              مقارنة الثقة المعايرة (<BdiValue>Confidence</BdiValue>) والإنتروبيا التنبؤية المطبّعة (
              <BdiValue>Normalized Entropy</BdiValue>) مع العتبات التجريبية المعتمدة.
            </CardDescription>
          </div>
          <Badge variant={result.reviewRequired ? "warning" : "info"}>
            {result.reviewRequired ? "مراجعة بشرية مطلوبة" : "لم تُفعّل قاعدة المراجعة التجريبية"}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Confidence card */}
          <div className="space-y-3 rounded-xl border border-border-subtle bg-surface p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                <Gauge className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>الثقة المعايرة (<BdiValue>Confidence</BdiValue>)</span>
              </div>
              <Badge variant={analysis.confidenceBelowThreshold ? "warning" : "info"}>
                {analysis.confidenceBelowThreshold ? "أقل من العتبة" : "ضمن الحد"}
              </Badge>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <BdiValue numeric className="text-2xl font-bold text-foreground">
                {formatConfidence(result.confidence)}
              </BdiValue>
              <span className="text-xs text-muted-foreground">
                العتبة:{" "}
                <BdiValue numeric className="font-semibold text-foreground">
                  ≥ {formatThreshold(result.confidenceThreshold)}
                </BdiValue>
              </span>
            </div>

            <Progress
              value={result.confidence * 100}
              label="مقياس الثقة المعايرة"
              barClassName={cn(
                analysis.confidenceBelowThreshold ? "bg-warning" : "bg-chart-primary",
              )}
            />

            <p className="text-xs text-muted-foreground leading-relaxed">
              عتبة الثقة التجريبية تساوي{" "}
              <BdiValue numeric className="font-semibold text-foreground">
                {formatThreshold(result.confidenceThreshold)}
              </BdiValue>
              ؛ أي قيمة أدنى منها تستدعي مراجعة بشرية.
            </p>
          </div>

          {/* Normalized Entropy card */}
          <div className="space-y-3 rounded-xl border border-border-subtle bg-surface p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                <Scale className="h-4 w-4 text-chart-secondary" aria-hidden="true" />
                <span>الإنتروبيا المطبّعة (<BdiValue>Entropy</BdiValue>)</span>
              </div>
              <Badge variant={analysis.entropyAboveThreshold ? "warning" : "info"}>
                {analysis.entropyAboveThreshold ? "أعلى من العتبة" : "ضمن الحد"}
              </Badge>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <BdiValue numeric className="text-2xl font-bold text-foreground">
                {formatEntropy(result.normalizedEntropy)}
              </BdiValue>
              <span className="text-xs text-muted-foreground">
                العتبة:{" "}
                <BdiValue numeric className="font-semibold text-foreground">
                  ≤ {formatThreshold(result.entropyThreshold)}
                </BdiValue>
              </span>
            </div>

            <Progress
              value={result.normalizedEntropy * 100}
              label="مقياس الإنتروبيا المطبّعة"
              barClassName={cn(
                analysis.entropyAboveThreshold ? "bg-warning" : "bg-chart-secondary",
              )}
            />

            <p className="text-xs text-muted-foreground leading-relaxed">
              عتبة الإنتروبيا المطبّعة تساوي{" "}
              <BdiValue numeric className="font-semibold text-foreground">
                {formatThreshold(result.entropyThreshold)}
              </BdiValue>
              ؛ كلما ارتفعت القيمة زاد تشتّت الاحتمالات بين الفئات.
            </p>
          </div>
        </div>

        <div
          className={cn(
            "flex items-start gap-2.5 rounded-xl border p-3.5 text-xs sm:text-sm leading-relaxed",
            result.reviewRequired
              ? "border-warning/35 bg-warning-soft text-warning-text"
              : "border-info/30 bg-info-soft text-info-text",
          )}
        >
          {result.reviewRequired ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <p>{analysis.summaryText}</p>
        </div>
      </CardContent>
    </Card>
  );
}
