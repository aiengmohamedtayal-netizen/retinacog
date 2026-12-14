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
import { DR_CLASSES } from "@/config/model";
import type { AnalysisResponse } from "@/features/analysis/types/analysis";
import { cn } from "@/lib/cn";
import { formatProbabilityPercent } from "@/lib/formatters";

export interface ProbabilityDistributionChartProps {
  result: AnalysisResponse;
}

export function ProbabilityDistributionChart({ result }: ProbabilityDistributionChartProps) {
  const probabilities = result.calibrationApplied
    ? result.calibratedProbabilities
    : result.rawProbabilities;

  const chartData = DR_CLASSES.map((cls) => {
    const value = probabilities[cls.index] ?? 0;
    return {
      index: cls.index,
      code: cls.code,
      shortArabicLabel: cls.shortArabicLabel,
      arabicLabel: cls.arabicLabel,
      probability: value,
      percentNumber: Number((value * 100).toFixed(1)),
      percentText: formatProbabilityPercent(value),
      isPredicted: cls.index === result.predictedClassIndex,
    };
  });

  const textSummary = chartData
    .map((item) => `${item.code} (${item.shortArabicLabel}): ${item.percentText}`)
    .join("، ");

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>توزيع احتمالات الفئات الخمس</CardTitle>
            <CardDescription>
              {result.calibrationApplied
                ? "الاحتمالات المعايرة بعد تطبيق Temperature Scaling على مخرجات النموذج."
                : "الاحتمالات الأولية الخام (Softmax) عبر فئات التصنيف الخمس."}
            </CardDescription>
          </div>
          <Badge variant="outline">
            {result.calibrationApplied ? "احتمالات معايرة" : "احتمالات خام"}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Accessible Recharts visualization */}
        <div
          dir="ltr"
          role="img"
          aria-label={`رسم بياني لتوزيع احتمالات الفئات الخمس: ${textSummary}`}
          className="h-[220px] w-full min-w-0 rounded-xl border border-border-subtle bg-surface-subtle p-3"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
                stroke="var(--border)"
              />
              <XAxis
                type="number"
                domain={[0, 100]}
                tickFormatter={(v: number) => `${v}%`}
                tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
                axisLine={{ stroke: "var(--border)" }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="code"
                width={106}
                tick={{ fill: "var(--foreground)", fontSize: 12 }}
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
                formatter={(value: number) => [`${value.toFixed(1)}%`, "الاحتمال"]}
              />
              <Bar dataKey="percentNumber" radius={[0, 6, 6, 0]} barSize={20}>
                {chartData.map((entry) => (
                  <Cell
                    key={entry.code}
                    fill={
                      entry.isPredicted ? "var(--chart-primary)" : "var(--chart-secondary)"
                    }
                    fillOpacity={entry.isPredicted ? 1 : 0.65}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Accessible structured horizontal list & screen-reader friendly text alternative */}
        <div className="space-y-2.5" aria-label="جدول تفصيلي لاحتمالات الفئات الخمس">
          {chartData.map((item) => (
            <div
              key={item.code}
              className={cn(
                "rounded-xl border px-3.5 py-2.5 transition-colors",
                item.isPredicted
                  ? "border-primary/40 bg-accent/55"
                  : "border-border-subtle bg-surface",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-card border border-border text-[11px] font-semibold metric-value">
                    {item.index}
                  </span>
                  <span className="font-semibold text-foreground">{item.shortArabicLabel}</span>
                  <BdiValue className="text-xs text-muted-foreground font-mono">
                    {item.code}
                  </BdiValue>
                  {item.isPredicted ? (
                    <Badge variant="default" className="text-[11px]">
                      الفئة المقدّرة
                    </Badge>
                  ) : null}
                </div>
                <BdiValue
                  numeric
                  className={cn(
                    "font-semibold text-sm",
                    item.isPredicted ? "text-primary" : "text-foreground",
                  )}
                >
                  {item.percentText}
                </BdiValue>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-card">
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    item.isPredicted ? "bg-chart-primary" : "bg-chart-secondary/75",
                  )}
                  style={{ width: `${Math.max(2, item.percentNumber)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <p className="sr-only">ملخص نصي للرسم البياني لتوزيع الاحتمالات: {textSummary}.</p>
      </CardContent>
    </Card>
  );
}
