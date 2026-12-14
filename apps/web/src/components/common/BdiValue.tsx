import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface BdiValueProps extends HTMLAttributes<HTMLElement> {
  numeric?: boolean;
}

/**
 * Isolates English identifiers, filenames, model names, hashes, and Latin metrics
 * inside Arabic RTL paragraphs so bidirectional reordering never scrambles them.
 */
export function BdiValue({ numeric = false, className, children, ...props }: BdiValueProps) {
  return (
    <bdi
      dir="ltr"
      className={cn(numeric ? "metric-value" : "ltr-inline", "inline-block", className)}
      {...props}
    >
      {children}
    </bdi>
  );
}
