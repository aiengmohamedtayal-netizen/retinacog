import { ShieldAlert } from "lucide-react";
import { cn } from "@/lib/cn";

export interface AcademicDisclaimerBannerProps {
  compact?: boolean;
  className?: string;
}

export function AcademicDisclaimerBanner({
  compact = false,
  className,
}: AcademicDisclaimerBannerProps) {
  if (compact) {
    return (
      <aside
        aria-label="إخلاء مسؤولية أكاديمي"
        className={cn(
          "rounded-xl border border-warning/30 bg-warning-soft/75 p-3 text-xs leading-relaxed text-warning-text",
          className,
        )}
      >
        <div className="flex items-start gap-2">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <strong className="font-semibold">نظام أكاديمي تجريبي:</strong> مخصص لأغراض البحث
            التعليمي فقط (<bdi dir="ltr">AI315</bdi>) وليس أداة تشخيص طبي أو بديلًا عن طبيب العيون.
          </p>
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-label="إخلاء مسؤولية أكاديمي وطبي"
      className={cn(
        "rounded-xl border border-warning/35 bg-warning-soft p-4 text-sm text-warning-text",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold">تنبيه أكاديمي وإخلاء مسؤولية طبي</p>
          <p className="text-xs sm:text-sm leading-relaxed opacity-95">
            تطبيق <bdi dir="ltr">RetinaCog</bdi> نموذج بحثي وتجريبي ضمن مقرر{" "}
            <bdi dir="ltr">AI315 — Computational Cognitive Science</bdi>. لم يخضع للتحقق السريري،
            ولا يقدّم تشخيصًا طبيًا، ولا يغني بأي حال عن الفحص الإكلينيكي لدى اختصاصي طب وجراحة
            العيون.
          </p>
        </div>
      </div>
    </aside>
  );
}
