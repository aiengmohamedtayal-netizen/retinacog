import { AlertTriangle, EyeOff, Info, ShieldAlert } from "lucide-react";
import { BdiValue } from "@/components/common/BdiValue";
import { Badge } from "@/components/ui/badge";
import type { ReviewUiStatus } from "@/features/analysis/types/analysis";
import { mapReviewReason } from "@/features/analysis/utils/review-policy";
import { cn } from "@/lib/cn";

export interface ReviewStatusBannerProps {
  status: ReviewUiStatus;
  reviewReasons?: string[];
  className?: string;
}

/**
 * Implements Section 16 review-status semantics:
 * - REVIEW_REQUIRED: amber styling + icon + explicit text + every review reason
 * - NO_REVIEW_FLAG: neutral blue/teal styling (NEVER green "healthy"), exact non-clinical wording
 * - EXPLANATION_UNAVAILABLE: informational/amber hybrid stating prediction exists without Grad-CAM
 * - ANALYSIS_FAILED: muted red accessible error state
 */
export function ReviewStatusBanner({
  status,
  reviewReasons = [],
  className,
}: ReviewStatusBannerProps) {
  const mappedReasons = reviewReasons.map(mapReviewReason);

  if (status === "REVIEW_REQUIRED") {
    return (
      <section
        aria-label="حالة المراجعة البشرية"
        className={cn(
          "rounded-xl border border-warning/40 bg-warning-soft p-4 sm:p-5 text-warning-text",
          className,
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-warning/20 text-warning-text border border-warning/35">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold">يُنصح بمراجعة بشرية متخصصة</h2>
                <Badge variant="warning">
                  <BdiValue>REVIEW_REQUIRED</BdiValue>
                </Badge>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed opacity-95">
                تم تفعيل قاعدة المراجعة البشرية التجريبية (<BdiValue>Human-in-the-Loop</BdiValue>)
                بسبب تجاوز إحدى عتبات الثقة أو الإنتروبيا التنبؤية. لا يجوز الاعتماد على هذا المخرج
                بمفرده.
              </p>
            </div>
          </div>
        </div>

        {mappedReasons.length > 0 ? (
          <ul className="mt-4 space-y-2 border-t border-warning/25 pt-3.5">
            {mappedReasons.map((reason) => (
              <li
                key={reason.code}
                className="flex flex-col gap-0.5 rounded-lg bg-card/65 px-3.5 py-2.5 text-foreground border border-warning/25"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold">{reason.title}</span>
                  <code
                    dir="ltr"
                    className="rounded bg-warning-soft px-1.5 py-0.5 font-mono text-[11px] text-warning-text"
                  >
                    {reason.code}
                  </code>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{reason.detail}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    );
  }

  if (status === "EXPLANATION_UNAVAILABLE") {
    return (
      <section
        aria-label="حالة التفسير البصري"
        className={cn(
          "rounded-xl border border-warning/35 bg-warning-soft/80 p-4 sm:p-5 text-warning-text",
          className,
        )}
      >
        <div className="flex items-start gap-3">
          <EyeOff className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold">خريطة التفسير البصري غير متوفرة لهذه العينة</h2>
              <Badge variant="warning">
                <BdiValue>EXPLANATION_UNAVAILABLE</BdiValue>
              </Badge>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed opacity-95">
              توفّر مخرج التصنيف الرقمي ومقاييس عدم اليقين، لكن تعذّر توليد خريطة{" "}
              <BdiValue>Grad-CAM</BdiValue>. يُنصح بالرجوع إلى الصورة الأصلية ومراجعتها بشريًا.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (status === "ANALYSIS_FAILED") {
    return (
      <section
        aria-label="فشل التحليل"
        className={cn(
          "rounded-xl border border-destructive/35 bg-destructive-soft p-4 sm:p-5 text-destructive-text",
          className,
        )}
      >
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold">تعذّر إتمام التحليل</h2>
              <Badge variant="destructive">
                <BdiValue>ANALYSIS_FAILED</BdiValue>
              </Badge>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed opacity-95">
              لم تكتمل عملية التنبؤ. يُرجى إعادة المحاولة أو استبدال الصورة.
            </p>
          </div>
        </div>
      </section>
    );
  }

  // NO_REVIEW_FLAG — deliberately calm blue/teal styling, NEVER green "healthy"
  return (
    <section
      aria-label="حالة قاعدة المراجعة التجريبية"
      className={cn(
        "rounded-xl border border-info/35 bg-info-soft p-4 sm:p-5 text-info-text",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-info/15 border border-info/30 text-info-text">
          <Info className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold">لم تُفعّل قاعدة المراجعة التجريبية</h2>
            <Badge variant="info">
              <BdiValue>NO_REVIEW_FLAG</BdiValue>
            </Badge>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed opacity-95">
            لم ينطبق شرط التنبيه التلقائي للثقة أو الإنتروبيا على هذه العينة، لكن ذلك{" "}
            <strong className="font-semibold">لا يعني خلوّ العين من المرض ولا يُعدّ نتيجة آمنة طبيًا</strong>؛
            تظل المخرجات تجريبية وأكاديمية بالكامل.
          </p>
        </div>
      </div>
    </section>
  );
}
