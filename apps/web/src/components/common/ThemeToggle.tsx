import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/cn";
import type { ThemeMode } from "@/types/common";

const MODE_LABELS: Record<ThemeMode, string> = {
  dark: "داكن",
  light: "فاتح",
  system: "النظام",
};

export interface ThemeToggleProps {
  variant?: "segmented" | "button";
  className?: string;
}

export function ThemeToggle({ variant = "button", className }: ThemeToggleProps) {
  const { mode, resolvedTheme, setMode, cycleTheme } = useTheme();

  if (variant === "segmented") {
    const items: { value: ThemeMode; label: string; Icon: typeof Moon }[] = [
      { value: "dark", label: "داكن", Icon: Moon },
      { value: "light", label: "فاتح", Icon: Sun },
      { value: "system", label: "النظام", Icon: Monitor },
    ];

    return (
      <div
        role="group"
        aria-label="اختيار مظهر الواجهة"
        className={cn(
          "grid grid-cols-3 gap-1 rounded-xl border border-border bg-surface p-1",
          className,
        )}
      >
        {items.map(({ value, label, Icon }) => {
          const active = mode === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => setMode(value)}
              className={cn(
                "inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors",
                active
                  ? "bg-card text-foreground border border-border shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  const nextLabel =
    mode === "dark" ? "التبديل إلى الوضع الفاتح" : mode === "light" ? "استخدام تفضيل النظام" : "التبديل إلى الوضع الداكن";

  const CurrentIcon = mode === "system" ? Monitor : resolvedTheme === "dark" ? Moon : Sun;

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={cycleTheme}
      aria-label={`تغيير المظهر (الحالي: ${MODE_LABELS[mode]}). ${nextLabel}`}
      title={`المظهر الحالي: ${MODE_LABELS[mode]} — ${nextLabel}`}
      className={cn("shrink-0", className)}
    >
      <CurrentIcon className="h-4 w-4" aria-hidden="true" />
    </Button>
  );
}
