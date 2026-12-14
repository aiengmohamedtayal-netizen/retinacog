import { FlaskConical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";

export interface DemoModeBadgeProps {
  className?: string;
  label?: string;
}

/**
 * Clearly marks mock/demo outputs so frontend development data is never mistaken
 * for live PyTorch model inference.
 */
export function DemoModeBadge({
  className,
  label = "بيانات تجريبية للواجهة",
}: DemoModeBadgeProps) {
  return (
    <Badge variant="accent" className={cn("font-semibold", className)}>
      <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{label}</span>
    </Badge>
  );
}
