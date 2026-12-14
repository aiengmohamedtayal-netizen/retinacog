import { ScanEye } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { RetinaCogLogo } from "@/components/common/RetinaCogLogo";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { DemoModeBadge } from "@/components/feedback/DemoModeBadge";
import { Button } from "@/components/ui/button";
import { APP_ENV } from "@/config/env";
import { PAGE_TITLES } from "@/config/navigation";

export function TopHeader() {
  const { pathname } = useLocation();
  const meta = PAGE_TITLES[pathname] ?? {
    title: "RetinaCog",
    subtitle: "منصة أكاديمية تجريبية لتحليل صور قاع العين",
  };
  const isAnalyzeRoute = pathname === "/analyze";

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface-elevated/95 backdrop-blur-md pt-safe">
      <div className="mx-auto flex h-[68px] lg:h-[72px] max-w-[1360px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/"
            aria-label="RetinaCog — الرئيسية"
            className="shrink-0 rounded-lg lg:hidden"
          >
            <RetinaCogLogo compact />
          </Link>
          <div className="hidden h-6 w-px bg-border sm:block lg:hidden" aria-hidden="true" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground sm:text-base">
              {meta.title}
            </p>
            <p className="hidden truncate text-xs text-muted-foreground md:block">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {APP_ENV.isMockMode ? (
            <DemoModeBadge className="hidden sm:inline-flex" />
          ) : null}

          {!isAnalyzeRoute ? (
            <Button asChild size="default" className="hidden sm:inline-flex">
              <Link to="/analyze">
                <ScanEye className="h-4 w-4" aria-hidden="true" />
                <span>تحليل صورة</span>
              </Link>
            </Button>
          ) : null}

          <ThemeToggle variant="button" />
        </div>
      </div>
    </header>
  );
}
