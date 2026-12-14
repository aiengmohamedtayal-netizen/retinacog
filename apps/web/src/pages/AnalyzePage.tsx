import { FlaskConical, Play, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AcademicDisclaimerBanner } from "@/components/common/AcademicDisclaimerBanner";
import { BdiValue } from "@/components/common/BdiValue";
import { AnalysisProgressCard } from "@/components/feedback/AnalysisProgressCard";
import { DemoModeBadge } from "@/components/feedback/DemoModeBadge";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { APP_ENV } from "@/config/env";
import { AnalysisResultWorkspace } from "@/features/analysis/components/AnalysisResultWorkspace";
import { ImageDropZone } from "@/features/analysis/components/ImageDropZone";
import { MOCK_SCENARIO_LIST } from "@/features/analysis/fixtures/mock-scenarios";
import { useImageUpload } from "@/features/analysis/hooks/useImageUpload";
import { useRunAnalysis } from "@/features/analysis/hooks/useRunAnalysis";
import type { MockScenarioId } from "@/features/analysis/types/analysis";
import { useSystemHealth } from "@/features/system-status/hooks/useSystemHealth";
import { cn } from "@/lib/cn";
import { ApiClientError } from "@/services/api-client";

type MockSelection = "auto" | MockScenarioId;

export function AnalyzePage() {
  const {
    selected,
    validationError,
    isDragOver,
    setIsDragOver,
    selectFile,
    clearFile,
  } = useImageUpload();

  const { stage, result, error, isPending, runAnalysis, resetAnalysis } = useRunAnalysis();
  const { data: systemHealth, isError: isHealthError } = useSystemHealth();
  const [mockSelection, setMockSelection] = useState<MockSelection>("auto");
  const resultFocusRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (stage === "success" && result) {
      resultFocusRef.current?.focus();
    }
  }, [stage, result]);

  const handleSelectFile = (file: File | null | undefined): boolean => {
    const ok = selectFile(file);
    if (ok) {
      resetAnalysis();
    }
    return ok;
  };

  const handleClearFile = () => {
    clearFile();
    resetAnalysis();
  };

  const handleStartAnalysis = () => {
    if (!selected || isPending) return;
    runAnalysis({
      file: selected.file,
      localPreviewUrl: selected.previewUrl,
      mockScenario: mockSelection === "auto" ? undefined : mockSelection,
    });
  };

  const isAnalyzeDisabled = !selected || Boolean(validationError) || isPending;
  const isApiUnavailable =
    !APP_ENV.isMockMode && (isHealthError || systemHealth?.status === "offline");
  const isModelNotReady = !APP_ENV.isMockMode && systemHealth?.status === "degraded";

  return (
    <div className="space-y-6">
      <section aria-labelledby="analyze-heading" className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 id="analyze-heading" className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                تحليل صورة قاع العين
              </h1>
              {APP_ENV.isMockMode ? <DemoModeBadge /> : null}
            </div>
            <p className="text-sm text-muted-foreground">
              اختر صورة بصيغة <BdiValue>JPG</BdiValue> أو <BdiValue>JPEG</BdiValue> أو{" "}
              <BdiValue>PNG</BdiValue> لتجربة مسار التحليل الكامل وحالات عدم اليقين و{" "}
              <BdiValue>Grad-CAM</BdiValue>.
            </p>
          </div>

          {result || error ? (
            <Button variant="outline" size="sm" onClick={handleClearFile}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>تحليل صورة جديدة</span>
            </Button>
          ) : null}
        </div>

        {isApiUnavailable ? (
          <div
            role="status"
            className="rounded-xl border border-destructive/30 bg-destructive-soft px-4 py-3 text-xs text-destructive-text"
          >
            <strong>الخدمة الخلفية غير متاحة حاليًا:</strong> تعذّر الوصول إلى خادم التحليل على{" "}
            <BdiValue>{APP_ENV.apiBaseUrl}</BdiValue>. تأكد من تشغيل خدمة <BdiValue>FastAPI</BdiValue>{" "}
            أو استخدم صفحة النتيجة التجريبية في القائمة.
          </div>
        ) : null}

        {isModelNotReady ? (
          <div
            role="status"
            className="rounded-xl border border-warning/35 bg-warning-soft px-4 py-3 text-xs text-warning-text"
          >
            <strong>النموذج غير جاهز بعد (MODEL_NOT_READY):</strong> الخادم متصل لكن تهيئة النموذج
            المرجعي لم تكتمل بعد.
          </div>
        ) : null}

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>رفع الصورة والتحقق الأولي</CardTitle>
                <CardDescription>
                  يبقى زر التشغيل غير مفعّل حتى اختيار صورة صالحة واجتياز فحص النوع والحجم في الواجهة.
                </CardDescription>
              </div>
              {selected ? (
                <Badge variant="info">جاهز للتشغيل</Badge>
              ) : (
                <Badge variant="outline">بانتظار اختيار صورة</Badge>
              )}
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            <ImageDropZone
              selected={selected}
              validationError={validationError}
              isDragOver={isDragOver}
              disabled={isPending}
              onDragOverChange={setIsDragOver}
              onSelectFile={handleSelectFile}
              onClearFile={handleClearFile}
            />

            {APP_ENV.isMockMode ? (
              <div className="space-y-2.5 rounded-xl border border-border-subtle bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span>سيناريو المحاكاة المحدّدة (وضع تطوير الواجهة فقط)</span>
                  </div>
                  <Badge variant="accent">
                    <FlaskConical className="h-3 w-3" aria-hidden="true" />
                    <span>Mock Adapter</span>
                  </Badge>
                </div>

                <div
                  role="radiogroup"
                  aria-label="اختيار سيناريو المحاكاة التجريبي"
                  className="flex flex-wrap gap-2"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={mockSelection === "auto"}
                    disabled={isPending}
                    onClick={() => setMockSelection("auto")}
                    className={cn(
                      "min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                      mockSelection === "auto"
                        ? "border-primary bg-accent text-accent-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    تلقائي محدّد حسب الملف
                  </button>

                  {MOCK_SCENARIO_LIST.map((scenario) => (
                    <button
                      key={scenario.id}
                      type="button"
                      role="radio"
                      aria-checked={mockSelection === scenario.id}
                      disabled={isPending}
                      onClick={() => setMockSelection(scenario.id)}
                      className={cn(
                        "min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                        mockSelection === scenario.id
                          ? "border-primary bg-accent text-accent-foreground"
                          : "border-border bg-card text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {scenario.arabicTitle}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
              <p className="text-xs text-muted-foreground">
                {APP_ENV.isMockMode
                  ? "تُنتج هذه المرحلة بيانات محاكاة محدّدة لاختبار الواجهة وليست نتيجة نموذج فعلي."
                  : "سيتم إرسال الصورة إلى نقطة نهاية POST /api/v1/analyze."}
              </p>

              <Button
                type="button"
                size="lg"
                disabled={isAnalyzeDisabled}
                onClick={handleStartAnalysis}
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>{isPending ? "جاري التحليل..." : "تشغيل التحليل"}</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>

      {stage === "uploading" || stage === "processing" ? (
        <AnalysisProgressCard stage={stage} isMockMode={APP_ENV.isMockMode} />
      ) : null}

      {stage === "error" && error ? (
        <ErrorState
          title="تعذّر إكمال التحليل"
          description={
            error instanceof ApiClientError
              ? error.message
              : "حدث خطأ غير متوقع أثناء معالجة الصورة. يمكنك إعادة المحاولة أو اختيار صورة أخرى."
          }
          errorCode={error instanceof ApiClientError ? error.code : "ANALYSIS_FAILED"}
          onRetry={selected ? handleStartAnalysis : undefined}
          onReplaceImage={handleClearFile}
        />
      ) : null}

      {stage === "success" && result ? (
        <AnalysisResultWorkspace result={result} headingRef={resultFocusRef} />
      ) : null}

      {stage !== "success" ? <AcademicDisclaimerBanner /> : null}
    </div>
  );
}
