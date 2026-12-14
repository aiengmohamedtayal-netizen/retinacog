import { AcademicDisclaimerBanner } from "@/components/common/AcademicDisclaimerBanner";
import { BdiValue } from "@/components/common/BdiValue";
import { ApiUnavailableBanner } from "@/components/feedback/ApiUnavailableBanner";
import { CardSkeleton } from "@/components/feedback/CardSkeleton";
import { DemoModeBadge } from "@/components/feedback/DemoModeBadge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { APP_ENV } from "@/config/env";
import { DR_CLASSES, MODEL_CONFIG } from "@/config/model";
import { DomainShiftNotice } from "@/features/model-info/components/DomainShiftNotice";
import { ModelSpecsGrid } from "@/features/model-info/components/ModelSpecsGrid";
import { useModelInfo } from "@/features/model-info/hooks/useModelInfo";

export function ModelPage() {
  const { data, isLoading, isError, refetch } = useModelInfo();

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            النموذج والأداء الموثّق (<BdiValue>{MODEL_CONFIG.architecture}</BdiValue>)
          </h1>
          {APP_ENV.isMockMode ? <DemoModeBadge label="بيانات موثّقة ثابتة (وضع الواجهة)" /> : null}
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          توثيق شفاف للمواصفات التقنية والمؤشرات المتحقّق منها فقط، مع توضيح صريح لفجوة الاختبار
          الخارجي وعدم ثبوت الاعتماد السريري.
        </p>
      </div>

      {isError ? <ApiUnavailableBanner onRetry={() => void refetch()} /> : null}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <CardSkeleton lines={2} />
          <CardSkeleton lines={2} />
          <CardSkeleton lines={2} />
          <CardSkeleton lines={2} />
        </div>
      ) : (
        <ModelSpecsGrid />
      )}

      <DomainShiftNotice />

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>خريطة الفئات الخمس ومواصفة الإخراج</CardTitle>
              <CardDescription>
                توزيع الفئات المعتمد في عقد الواجهة الخلفية (<BdiValue>/api/v1/model</BdiValue>).
              </CardDescription>
            </div>
            <Badge variant="outline">
              <BdiValue>{data?.modelVersion ?? MODEL_CONFIG.modelVersion}</BdiValue>
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[520px] border-collapse text-right text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-border bg-surface text-muted-foreground">
                  <th scope="col" className="px-4 py-2.5 font-semibold">الفهرس</th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">التسمية القياسية</th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">التسمية العربية</th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">الوصف الأكاديمي</th>
                </tr>
              </thead>
              <tbody>
                {DR_CLASSES.map((cls) => (
                  <tr
                    key={cls.code}
                    className="border-b border-border-subtle last:border-b-0 odd:bg-card even:bg-surface-subtle/50"
                  >
                    <td className="px-4 py-3 font-semibold">
                      <BdiValue numeric>{cls.index}</BdiValue>
                    </td>
                    <td className="px-4 py-3">
                      <code dir="ltr" className="rounded bg-surface px-2 py-0.5 font-mono text-xs text-primary">
                        {cls.code}
                      </code>
                    </td>
                    <td className="px-4 py-3 font-medium text-foreground">{cls.arabicLabel}</td>
                    <td className="px-4 py-3 text-muted-foreground">{cls.academicSummary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <AcademicDisclaimerBanner />
    </div>
  );
}
