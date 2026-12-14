import { AlertTriangle, RotateCcw } from "lucide-react";
import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { devLogger } from "@/lib/logger";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Arabic user-safe error boundary.
 * Never exposes raw JavaScript stack traces to end users; logs sanitized diagnostics in dev only.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    devLogger.error("Unhandled UI rendering error", {
      name: error.name,
      hasComponentStack: Boolean(info.componentStack),
    });
  }

  handleReload = () => {
    this.setState({ hasError: false });
    window.location.assign("/");
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-background p-6 text-foreground">
          <div className="retinacog-card max-w-md space-y-4 p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive-soft text-destructive-text">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h1 className="text-lg font-semibold">حدث خطأ غير متوقع في عرض الواجهة</h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                توقفت هذه الشاشة عن الاستجابة بشكل غير متوقع. يمكنك إعادة تحميل مساحة العمل بأمان
                دون فقدان إعدادات المظهر.
              </p>
            </div>
            <Button onClick={this.handleReload} className="w-full">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              العودة إلى الصفحة الرئيسية
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
