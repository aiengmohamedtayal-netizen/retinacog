import { AlertTriangle, Info, Wrench } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export interface InlineWarningProps {
  title: string;
  description: string;
  tone?: "warning" | "info" | "technical";
  className?: string;
}

export function InlineWarning({
  title,
  description,
  tone = "warning",
  className,
}: InlineWarningProps) {
  const variant = tone === "warning" ? "warning" : tone === "info" ? "info" : "neutral";
  const Icon = tone === "warning" ? AlertTriangle : tone === "info" ? Info : Wrench;

  return (
    <Alert variant={variant} role="note" className={className}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        <AlertTitle className="text-sm">{title}</AlertTitle>
        <AlertDescription>{description}</AlertDescription>
      </div>
    </Alert>
  );
}
