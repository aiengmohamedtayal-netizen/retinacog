import { CloudOff, RefreshCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export interface ApiUnavailableBannerProps {
  onRetry?: () => void;
  className?: string;
}

export function ApiUnavailableBanner({ onRetry, className }: ApiUnavailableBannerProps) {
  return (
    <Alert variant="destructive" role="alert" className={className}>
      <CloudOff className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="flex flex-1 flex-wrap items-center justify-between gap-3">
        <div>
          <AlertTitle>خدمة التحليل الخلفية غير متاحة حاليًا</AlertTitle>
          <AlertDescription>
            تعذّر الوصول إلى نقطة نهاية <bdi dir="ltr">FastAPI</bdi>. تحقق من تشغيل الخادم أو انتقل إلى
            وضع العرض التجريبي لفحص واجهة النظام.
          </AlertDescription>
        </div>
        {onRetry ? (
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            إعادة الفحص
          </Button>
        ) : null}
      </div>
    </Alert>
  );
}
