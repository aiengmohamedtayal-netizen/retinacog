import { useQuery } from "@tanstack/react-query";
import { FlaskConical, ScanEye } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { BdiValue } from "@/components/common/BdiValue";
import { DemoModeBadge } from "@/components/feedback/DemoModeBadge";
import { ErrorState } from "@/components/feedback/ErrorState";
import { PageSkeleton } from "@/components/feedback/PageSkeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { demoAnalysisQueryOptions } from "@/features/analysis/api/analysis-queries";
import { AnalysisResultWorkspace } from "@/features/analysis/components/AnalysisResultWorkspace";
import { MOCK_SCENARIO_LIST } from "@/features/analysis/fixtures/mock-scenarios";
import type { MockScenarioId } from "@/features/analysis/types/analysis";
import { cn } from "@/lib/cn";

export function AnalysisResultPage() {
  const [selectedScenario, setSelectedScenario] = useState<MockScenarioId>("review_required");

  const activeDataScenario: Exclude<MockScenarioId, "api_failure"> =
    selectedScenario === "api_failure" ? "high_confidence" : selectedScenario;

  const { data, isLoading, isError, refetch } = useQuery({
    ...demoAnalysisQueryOptions(activeDataScenario),
    enabled: selectedScenario !== "api_failure",
  });

  const activeMeta = MOCK_SCENARIO_LIST.find((s) => s.id === selectedScenario);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              معاينة نتيجة التحليل التجريبية
            </h1>
            <DemoModeBadge />
          </div>
          <p className="text-sm text-muted-foreground">
            استعراض جميع حالات مخرجات <BdiValue>RetinaCog</BdiValue> باستخدام بيانات محاكاة
            محددة وصور شبكية اصطناعية خالية من بيانات المرضى.
          </p>
        </div>

        <Button asChild variant="outline" size="default">
          <Link to="/analyze">
            <ScanEye className="h-4 w-4" aria-hidden="true" />
            <span>تجربة رفع صورة</span>
          </Link>
        </Button>
      </div>

      {/* Deterministic Scenario Switcher */}
      <Card>
        <CardContent className="space-y-3 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <FlaskConical className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>اختر حالة العرض التجريبية (Fixtures محددة)</span>
          </div>

          <div
            role="tablist"
            aria-label="سيناريوهات العرض التجريبية"
            className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5"
          >
            {MOCK_SCENARIO_LIST.map((scenario) => {
              const active = selectedScenario === scenario.id;
              return (
                <button
                  key={scenario.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedScenario(scenario.id)}
                  className={cn(
                    "flex flex-col items-start gap-1 rounded-xl border p-3 text-right transition-colors",
                    active
                      ? "border-primary bg-accent text-accent-foreground"
                      : "border-border-subtle bg-surface text-foreground hover:bg-surface-subtle",
                  )}
                >
                  <code dir="ltr" className="font-mono text-[10px] opacity-85">
                    {scenario.shortBadge}
                  </code>
                  <span className="text-xs font-semibold leading-snug">{scenario.arabicTitle}</span>
                </button>
              );
            })}
          </div>

          {activeMeta ? (
            <p className="text-xs text-muted-foreground">{activeMeta.description}</p>
          ) : null}
        </CardContent>
      </Card>

      {selectedScenario === "api_failure" ? (
        <ErrorState
          title="تعذّر استلام نتيجة التحليل من الخدمة الخلفية"
          description="هذه محاكاة لحالة فشل الاتصال بـ FastAPI (ANALYSIS_FAILED). لا تُعرض تفاصيل تقنية خام للمستخدم النهائي، مع إتاحة إعادة المحاولة أو التبديل إلى حالة أخرى."
          errorCode="MOCK_API_FAILURE"
          onRetry={() => setSelectedScenario("high_confidence")}
          retryLabel="العودة إلى نتيجة تجريبية صالحة"
        />
      ) : isLoading ? (
        <PageSkeleton />
      ) : isError || !data ? (
        <ErrorState
          title="تعذّر تحميل بيانات العرض التجريبي"
          description="حدث خلل أثناء قراءة عينة العرض المحلية. يُرجى إعادة المحاولة."
          onRetry={() => void refetch()}
        />
      ) : (
        <AnalysisResultWorkspace result={data} />
      )}
    </div>
  );
}
