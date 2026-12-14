import { AlertTriangle } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BdiValue } from "@/components/common/BdiValue";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MODEL_CONFIG } from "@/config/model";
import { formatProbabilityPercent } from "@/lib/formatters";

export function DomainShiftNotice() {
  const { confusedAsNoDr, totalModerate, phaseLabel } = MODEL_CONFIG.externalModerateConfusion;
  const remainingCount = totalModerate - confusedAsNoDr;
  const confusedRatio = confusedAsNoDr / totalModerate;
  const remainingRatio = remainingCount / totalModerate;

  // Chart built strictly from verified Phase 04 external Moderate-to-No_DR numbers
  const verifiedConfusionData = [
    {
      label: "Moderate → No_DR",
      arabic: "مصنّفة خطأً كـ No_DR",
      count: confusedAsNoDr,
      ratioText: formatProbabilityPercent(confusedRatio),
      color: "var(--chart-warning)",
    },
    {
      label: "Other Predictions",
      arabic: "باقي التنبؤات ضمن أمثلة Moderate",
      count: remainingCount,
      ratioText: formatProbabilityPercent(remainingRatio),
      color: "var(--chart-secondary)",
    },
  ];

  return (
    <Card className="border-warning/35">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning-text" aria-hidden="true" />
              <span>قيد علمي رئيسي: الانزياح المجالي (<BdiValue>Domain Shift</BdiValue>)</span>
            </CardTitle>
            <CardDescription>
              فجوة الأداء الموثّقة بين التقييم الداخلي والاختبار الخارجي على{" "}
              <BdiValue>IDRiD</BdiValue> في تحليل <BdiValue>{phaseLabel}</BdiValue>.
            </CardDescription>
          </div>
          <Badge variant="warning">تحليل {phaseLabel} الموثّق</Badge>
        </div>
      </CardHeader>

      <CardContent className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-6">
          <p className="text-sm text-foreground leading-relaxed">
            تنخفض دقة النموذج من التقييم الداخلي إلى نحو{" "}
            <BdiValue numeric className="font-semibold">
              45%
            </BdiValue>{" "}
            عند اختباره خارجيًا على مجموعة <BdiValue>IDRiD</BdiValue>. يعكس هذا الانخفاض حساسية
            الشبكة لاختلاف كاميرات التصوير، توازن الألوان، خصائص الإضاءة، وتوزيع الفئات بين
            المستشفيات ومجموعات البيانات.
          </p>

          <div className="rounded-xl border border-warning/35 bg-warning-soft p-4 text-warning-text space-y-1.5">
            <p className="text-sm font-semibold">
              خلط فئة <BdiValue>Moderate</BdiValue> مع <BdiValue>No_DR</BdiValue> في الاختبار
              الخارجي
            </p>
            <p className="text-xs sm:text-sm leading-relaxed">
              في تحليل <BdiValue>{phaseLabel}</BdiValue> المسجّل، صُنّفت{" "}
              <BdiValue numeric className="font-bold">
                {confusedAsNoDr}
              </BdiValue>{" "}
              عينة من أصل{" "}
              <BdiValue numeric className="font-bold">
                {totalModerate}
              </BdiValue>{" "}
              عينة من فئة <BdiValue>Moderate</BdiValue> (بنسبة{" "}
              <BdiValue numeric className="font-bold">
                {formatProbabilityPercent(confusedRatio)}
              </BdiValue>
              ) على أنها <BdiValue>No_DR</BdiValue>. لذلك لا يُعدّ عدم وجود تنبيه مراجعة دليلًا على
              السلامة السريرية.
            </p>
          </div>
        </div>

        <div className="space-y-3 lg:col-span-6">
          <p className="text-xs font-semibold text-muted-foreground">
            توزيع أمثلة فئة <BdiValue>Moderate</BdiValue> في الاختبار الخارجي (<BdiValue numeric>{totalModerate}</BdiValue> عينة موثّقة)
          </p>
          <div
            dir="ltr"
            role="img"
            aria-label={`مخطط موثق لأمثلة فئة Moderate في الاختبار الخارجي: ${confusedAsNoDr} من أصل ${totalModerate} صُنّفت كـ No_DR، و ${remainingCount} باقي التنبؤات`}
            className="h-[155px] w-full rounded-xl border border-border-subtle bg-surface-subtle p-3"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={verifiedConfusionData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
                <XAxis
                  type="number"
                  domain={[0, totalModerate]}
                  tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
                  axisLine={{ stroke: "var(--border)" }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={126}
                  tick={{ fill: "var(--foreground)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "var(--surface)" }}
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    borderColor: "var(--border)",
                    borderRadius: "0.75rem",
                    color: "var(--popover-foreground)",
                    fontSize: "12px",
                  }}
                  formatter={(val: number) => [`${val} / ${totalModerate}`, "عدد العينات"]}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={24}>
                  {verifiedConfusionData.map((entry) => (
                    <Cell key={entry.label} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            {verifiedConfusionData.map((item) => (
              <div key={item.label} className="rounded-lg border border-border-subtle bg-surface p-2.5">
                <p className="text-muted-foreground">{item.arabic}</p>
                <p className="mt-1 font-bold text-foreground">
                  <BdiValue numeric>
                    {item.count} / {totalModerate} ({item.ratioText})
                  </BdiValue>
                </p>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
