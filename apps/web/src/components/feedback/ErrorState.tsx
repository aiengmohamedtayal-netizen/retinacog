import { AlertOctagon, ImagePlus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/cn";

export interface ErrorStateProps {
  title: string;
  description: string;
  errorCode?: string;
  onRetry?: () => void;
  onReplaceImage?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title,
  description,
  errorCode,
  onRetry,
  onReplaceImage,
  retryLabel = "إعادة المحاولة",
  className,
}: ErrorStateProps) {
  return (
    <Card
      role="alert"
      className={cn("border-destructive/35 bg-destructive-soft/45", className)}
    >
      <CardContent className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive-soft text-destructive-text border border-destructive/30">
            <AlertOctagon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-foreground">{title}</h2>
              {errorCode ? (
                <span
                  dir="ltr"
                  className="rounded-md border border-destructive/30 bg-card px-2 py-0.5 font-mono text-[11px] text-destructive-text"
                >
                  {errorCode}
                </span>
              ) : null}
            </div>
            <p className="text-sm text-foreground/90 leading-relaxed">{description}</p>
          </div>
        </div>

        {(onRetry || onReplaceImage) ? (
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {onRetry ? (
              <Button onClick={onRetry} variant="default" size="default">
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {retryLabel}
              </Button>
            ) : null}
            {onReplaceImage ? (
              <Button onClick={onReplaceImage} variant="outline" size="default">
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                اختيار صورة أخرى
              </Button>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
