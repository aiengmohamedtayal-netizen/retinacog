import { CheckCircle2, Cpu, Loader2, Upload } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/cn";

export interface AnalysisProgressCardProps {
  stage: "uploading" | "processing";
  isMockMode: boolean;
}

export function AnalysisProgressCard({ stage, isMockMode }: AnalysisProgressCardProps) {
  const isUploading = stage === "uploading";
  const progressValue = isUploading ? 38 : 78;

  const steps = [
    {
      key: "uploading",
      label: isMockMode ? "تجهيز الصورة محليًا للتحليل التجريبي" : "رفع الصورة إلى خدمة التحليل",
      done: !isUploading,
      active: isUploading,
      Icon: Upload,
    },
    {
      key: "processing",
      label: isMockMode
        ? "تشغيل محوّل البيانات التجريبية وحساب مقاييس العرض"
        : "تطبيق المعالجة الأولية وتشغيل EfficientNet-B0 وحساب Grad-CAM",
      done: false,
      active: !isUploading,
      Icon: Cpu,
    },
  ];

  return (
    <Card
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="border-primary/30 bg-card"
    >
      <CardContent className="space-y-5 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground">
              {isUploading ? "جاري تجهيز الصورة..." : "جاري معالجة التحليل التجريبي..."}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isMockMode
                ? "تُنفَّذ الآن محاكاة محددة عبر محوّل الواجهة دون إرسال الصورة إلى خادم خارجي."
                : "يتم تطبيق المعالجة الأولية ومعايرة الاحتمالات وتوليد خريطة التفسير البصري."}
            </p>
          </div>
        </div>

        <Progress
          value={progressValue}
          label={isUploading ? "نسبة تجهيز الصورة" : "نسبة معالجة التحليل"}
        />

        <ol className="grid gap-2.5 sm:grid-cols-2">
          {steps.map(({ key, label, done, active, Icon }) => (
            <li
              key={key}
              className={cn(
                "flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm transition-colors",
                done
                  ? "border-primary/30 bg-accent/50 text-foreground"
                  : active
                    ? "border-primary/40 bg-surface text-foreground font-medium"
                    : "border-border-subtle bg-surface-subtle text-muted-foreground",
              )}
            >
              {done ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              ) : (
                <Icon
                  className={cn("h-4 w-4 shrink-0", active ? "text-primary" : "text-muted-foreground")}
                  aria-hidden="true"
                />
              )}
              <span>{label}</span>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
