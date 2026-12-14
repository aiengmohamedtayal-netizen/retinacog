import { Activity, FlaskConical, WifiOff } from "lucide-react";
import { BdiValue } from "@/components/common/BdiValue";
import { useSystemHealth } from "@/features/system-status/hooks/useSystemHealth";
import { cn } from "@/lib/cn";

export function ModelStatusIndicator({ compact = false }: { compact?: boolean }) {
  const { data, isError, isLoading } = useSystemHealth();

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs text-muted-foreground">
        <Activity className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
        <span>فحص حالة النموذج...</span>
      </div>
    );
  }

  if (isError || data?.status === "offline") {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive-soft px-3 py-2 text-xs text-destructive-text">
        <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">الخدمة الخلفية غير متصلة</span>
      </div>
    );
  }

  if (data?.status === "degraded") {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-warning/35 bg-warning-soft px-3 py-2 text-xs text-warning-text">
        <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">النموذج غير جاهز بعد</span>
      </div>
    );
  }

  const isMock = data?.mode === "mock";

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs",
        isMock
          ? "border-primary/25 bg-accent/60 text-accent-foreground"
          : "border-info/30 bg-info-soft text-info-text",
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        {isMock ? (
          <FlaskConical className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
        <div className="min-w-0">
          <p className="truncate font-semibold">
            {isMock ? "وضع محاكاة الواجهة" : "خدمة FastAPI جاهزة"}
          </p>
          {!compact ? (
            <p className="truncate text-[11px] opacity-85">
              <BdiValue>EfficientNet-B0</BdiValue> · <BdiValue>Stage B</BdiValue>
            </p>
          ) : null}
        </div>
      </div>
      <span
        className={cn(
          "h-2 w-2 shrink-0 rounded-full",
          isMock ? "bg-primary" : "bg-info",
        )}
        aria-hidden="true"
      />
    </div>
  );
}
