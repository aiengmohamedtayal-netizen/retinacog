import { EyeOff, Flame, Info, Layers, Maximize2 } from "lucide-react";
import { useState } from "react";
import { BdiValue } from "@/components/common/BdiValue";
import { DemoModeBadge } from "@/components/feedback/DemoModeBadge";
import { InlineWarning } from "@/components/feedback/InlineWarning";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AnalysisResponse } from "@/features/analysis/types/analysis";
import { formatClassLabel } from "@/features/analysis/utils/class-labels";

export interface GradCamComparisonViewerProps {
  result: AnalysisResponse;
}

export function GradCamComparisonViewer({ result }: GradCamComparisonViewerProps) {
  const [gradcamView, setGradcamView] = useState<"overlay" | "heatmap">("overlay");
  const [inspectOpen, setInspectOpen] = useState(false);

  const hasOriginal = Boolean(result.originalImageUrl);
  const hasOverlay = Boolean(result.gradcamOverlayUrl);
  const hasHeatmap = Boolean(result.gradcamHeatmapUrl);
  const hasAnyGradcam = hasOverlay || hasHeatmap;

  const targetClass = formatClassLabel(result.gradcamTargetClass);
  const activeGradcamUrl =
    gradcamView === "heatmap" && hasHeatmap
      ? result.gradcamHeatmapUrl
      : result.gradcamOverlayUrl ?? result.gradcamHeatmapUrl;

  const activeGradcamAlt =
    gradcamView === "heatmap"
      ? `خريطة الحرارة Grad-CAM للفئة المستهدفة ${targetClass.code}`
      : `تراكب Grad-CAM فوق صورة قاع العين للفئة المستهدفة ${targetClass.code}`;

  return (
    <Card>
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>المعاينة البصرية ومقارنة <BdiValue>Grad-CAM</BdiValue></CardTitle>
            <CardDescription>
              مقارنة صورة قاع العين الأصلية مع خريطة الإسهام المكاني المستخرجة من الطبقة المستهدفة{" "}
              <BdiValue>{result.gradcamTargetLayer ?? "features[-1]"}</BdiValue> للفئة{" "}
              <BdiValue>{targetClass.code}</BdiValue>.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {result.isMockData ? <DemoModeBadge /> : null}
            {hasOriginal || hasAnyGradcam ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setInspectOpen(true)}
                aria-label="تكبير معاينة الصور البصرية"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>تكبير المعاينة</span>
              </Button>
            ) : null}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {!hasAnyGradcam ? (
          <InlineWarning
            tone="warning"
            title="خريطة Grad-CAM غير متوفرة لهذه العينة"
            description="توفّر التصنيف الرقمي واحتمالات الفئات الخمس، لكن لم تتوفر طبقة التفسير البصري (EXPLANATION_UNAVAILABLE). تُعرض الصورة الأصلية فقط."
          />
        ) : null}

        <Tabs defaultValue={hasAnyGradcam ? "compare" : "original"}>
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <TabsList aria-label="خيارات عرض صور التحليل">
              <TabsTrigger value="original">الصورة الأصلية</TabsTrigger>
              <TabsTrigger value="gradcam">
                <BdiValue>Grad-CAM</BdiValue>
              </TabsTrigger>
              <TabsTrigger value="compare">مقارنة</TabsTrigger>
            </TabsList>

            {hasOverlay && hasHeatmap ? (
              <div
                role="group"
                aria-label="نمط طبقة Grad-CAM"
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface p-0.5 text-xs"
              >
                <button
                  type="button"
                  aria-pressed={gradcamView === "overlay"}
                  onClick={() => setGradcamView("overlay")}
                  className={
                    gradcamView === "overlay"
                      ? "inline-flex min-h-[32px] items-center gap-1 rounded-md bg-card px-2.5 py-1 font-medium text-foreground shadow-xs"
                      : "inline-flex min-h-[32px] items-center gap-1 rounded-md px-2.5 py-1 text-muted-foreground hover:text-foreground"
                  }
                >
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>التراكب</span>
                </button>
                <button
                  type="button"
                  aria-pressed={gradcamView === "heatmap"}
                  onClick={() => setGradcamView("heatmap")}
                  className={
                    gradcamView === "heatmap"
                      ? "inline-flex min-h-[32px] items-center gap-1 rounded-md bg-card px-2.5 py-1 font-medium text-foreground shadow-xs"
                      : "inline-flex min-h-[32px] items-center gap-1 rounded-md px-2.5 py-1 text-muted-foreground hover:text-foreground"
                  }
                >
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>خريطة الحرارة</span>
                </button>
              </div>
            ) : null}
          </div>

          <TabsContent value="original">
            <figure className="space-y-2">
              <div className="relative mx-auto aspect-square w-full max-w-[420px] overflow-hidden rounded-xl border border-border bg-background">
                {hasOriginal ? (
                  <img
                    src={result.originalImageUrl}
                    alt="صورة قاع العين الأصلية المستخدمة في التحليل"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
                    لا توجد صورة أصلية متاحة للعرض.
                  </div>
                )}
              </div>
              <figcaption className="text-center text-xs text-muted-foreground">
                الصورة الأصلية المدخلة قبل عرض طبقة التفسير البصري.
              </figcaption>
            </figure>
          </TabsContent>

          <TabsContent value="gradcam">
            <figure className="space-y-2">
              <div className="relative mx-auto aspect-square w-full max-w-[420px] overflow-hidden rounded-xl border border-border bg-background">
                {activeGradcamUrl ? (
                  <img
                    src={activeGradcamUrl}
                    alt={activeGradcamAlt}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground">
                    <EyeOff className="h-7 w-7" aria-hidden="true" />
                    <p className="text-sm font-medium text-foreground">
                      خريطة <BdiValue>Grad-CAM</BdiValue> غير متوفرة
                    </p>
                    <p className="max-w-xs text-xs leading-relaxed">
                      لم يُرجع محرك التحليل خريطة تفسير بصري لهذه العينة. يمكنك فحص الصورة الأصلية أو
                      الاعتماد على توزيع الاحتمالات ومقاييس عدم اليقين.
                    </p>
                  </div>
                )}
              </div>
              <figcaption className="text-center text-xs text-muted-foreground">
                {gradcamView === "heatmap"
                  ? "خريطة الحرارة المنفصلة لشدة الاستجابة المكانية."
                  : "تراكب Grad-CAM فوق مجال قاع العين."}
              </figcaption>
            </figure>
          </TabsContent>

          <TabsContent value="compare">
            <div className="grid gap-4 sm:grid-cols-2">
              <figure className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground">الصورة الأصلية</span>
                  <Badge variant="outline">المدخل</Badge>
                </div>
                <div className="aspect-square w-full overflow-hidden rounded-xl border border-border bg-background">
                  {hasOriginal ? (
                    <img
                      src={result.originalImageUrl}
                      alt="صورة قاع العين الأصلية ضمن وضع المقارنة"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center p-4 text-xs text-muted-foreground">
                      غير متوفرة
                    </div>
                  )}
                </div>
              </figure>

              <figure className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground">
                    {gradcamView === "heatmap" ? "خريطة الحرارة Grad-CAM" : "تراكب Grad-CAM"}
                  </span>
                  <Badge variant={hasAnyGradcam ? "accent" : "warning"}>
                    {hasAnyGradcam ? <BdiValue>{targetClass.code}</BdiValue> : "غير متوفر"}
                  </Badge>
                </div>
                <div className="aspect-square w-full overflow-hidden rounded-xl border border-border bg-background">
                  {activeGradcamUrl ? (
                    <img
                      src={activeGradcamUrl}
                      alt={activeGradcamAlt}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground">
                      <EyeOff className="h-6 w-6" aria-hidden="true" />
                      <p className="text-xs font-medium text-foreground">
                        خريطة التفسير البصري غير متاحة لهذه العينة
                      </p>
                    </div>
                  )}
                </div>
              </figure>
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex items-start gap-2.5 rounded-xl border border-info/25 bg-info-soft/75 px-3.5 py-3 text-xs sm:text-sm text-info-text">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="leading-relaxed">
            توضح <BdiValue>Grad-CAM</BdiValue> المناطق التي أثرت في قرار النموذج، ولا تمثل تحديدًا
            مؤكدًا للآفات.
          </p>
        </div>
      </CardContent>

      <ResponsiveModal
        open={inspectOpen}
        onOpenChange={setInspectOpen}
        title="معاينة موسّعة للصورة وخريطة Grad-CAM"
        description="عرض مقارن واضح للصورة الأصلية وطبقة التفسير البصري. توضح Grad-CAM المناطق التي أثرت في قرار النموذج، ولا تمثل تحديدًا مؤكدًا للآفات."
        contentClassName="max-w-4xl"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground">الصورة الأصلية</p>
            <div className="aspect-square overflow-hidden rounded-xl border border-border bg-background">
              {hasOriginal ? (
                <img
                  src={result.originalImageUrl}
                  alt="معاينة موسعة لصورة قاع العين الأصلية"
                  className="h-full w-full object-contain"
                />
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground">
              {gradcamView === "heatmap" ? "خريطة الحرارة Grad-CAM" : "تراكب Grad-CAM"}
            </p>
            <div className="aspect-square overflow-hidden rounded-xl border border-border bg-background">
              {activeGradcamUrl ? (
                <img
                  src={activeGradcamUrl}
                  alt={activeGradcamAlt}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground">
                  <EyeOff className="h-6 w-6" aria-hidden="true" />
                  <p className="text-xs">خريطة Grad-CAM غير متوفرة لهذه العينة.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </ResponsiveModal>
    </Card>
  );
}
