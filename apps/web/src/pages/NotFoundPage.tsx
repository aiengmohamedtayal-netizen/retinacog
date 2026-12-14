import { Compass, Home, ScanEye } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { BdiValue } from "@/components/common/BdiValue";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function NotFoundPage() {
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-[60vh] items-center justify-center py-8">
      <Card className="w-full max-w-lg text-center">
        <CardContent className="space-y-5 p-6 sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-surface text-primary">
            <Compass className="h-7 w-7" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <p className="font-mono text-xs font-semibold text-primary">
              <BdiValue numeric>404 · NOT FOUND</BdiValue>
            </p>
            <h1 className="text-xl font-bold text-foreground sm:text-2xl">
              الصفحة المطلوبة غير موجودة
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              المسار{" "}
              <code dir="ltr" className="rounded bg-surface px-2 py-0.5 font-mono text-xs text-foreground">
                {pathname}
              </code>{" "}
              غير مدرج ضمن مسارات تطبيق <BdiValue>RetinaCog</BdiValue> في هذه المرحلة.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Button asChild size="default">
              <Link to="/">
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>العودة إلى النظرة العامة</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="default">
              <Link to="/analyze">
                <ScanEye className="h-4 w-4" aria-hidden="true" />
                <span>تحليل صورة</span>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
