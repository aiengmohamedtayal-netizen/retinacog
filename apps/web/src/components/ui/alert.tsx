import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export const alertVariants = cva(
  "relative flex items-start gap-3 rounded-xl border p-4 text-sm leading-relaxed",
  {
    variants: {
      variant: {
        neutral: "border-border bg-surface text-foreground",
        info: "border-info/30 bg-info-soft text-info-text",
        warning: "border-warning/35 bg-warning-soft text-warning-text",
        destructive: "border-destructive/35 bg-destructive-soft text-destructive-text",
        success: "border-success/35 bg-success-soft text-success-text",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

export interface AlertProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {}

export function Alert({ className, variant, ...props }: AlertProps) {
  return <div className={cn(alertVariants({ variant }), className)} {...props} />;
}

export function AlertTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("font-semibold leading-snug", className)} {...props} />;
}

export function AlertDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("mt-1 text-xs sm:text-sm opacity-95 leading-relaxed", className)} {...props} />;
}
