import { NavLink } from "react-router-dom";
import { AcademicDisclaimerBanner } from "@/components/common/AcademicDisclaimerBanner";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { DemoModeBadge } from "@/components/feedback/DemoModeBadge";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Separator } from "@/components/ui/separator";
import { APP_ENV } from "@/config/env";
import { NAV_ITEMS } from "@/config/navigation";
import { ModelStatusIndicator } from "@/features/system-status/components/ModelStatusIndicator";
import { cn } from "@/lib/cn";
import { NavIcon } from "./NavIcon";

export interface MobileMoreSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MobileMoreSheet({ open, onOpenChange }: MobileMoreSheetProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <div className="flex items-center justify-between gap-2">
            <DrawerTitle>المزيد من الأقسام والإعدادات</DrawerTitle>
            {APP_ENV.isMockMode ? <DemoModeBadge /> : null}
          </div>
          <DrawerDescription>
            الوصول السريع إلى معاينة النتائج التجريبية، التوثيق الأكاديمي، ومظهر الواجهة.
          </DrawerDescription>
        </DrawerHeader>

        <div className="space-y-4">
          <nav aria-label="قائمة التنقل الإضافية" className="grid gap-1.5">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.id}
                to={item.path}
                end={item.path === "/"}
                onClick={() => onOpenChange(false)}
                className={({ isActive }) =>
                  cn(
                    "flex min-h-[46px] items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors",
                    isActive
                      ? "border-primary/25 bg-accent text-accent-foreground font-semibold"
                      : "border-border-subtle bg-surface text-foreground hover:bg-surface-subtle",
                  )
                }
              >
                <NavIcon name={item.icon} className="h-[18px] w-[18px] shrink-0" />
                <div className="min-w-0">
                  <p className="truncate leading-tight">{item.label}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{item.description}</p>
                </div>
              </NavLink>
            ))}
          </nav>

          <Separator />

          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted-foreground">مظهر الواجهة</p>
            <ThemeToggle variant="segmented" />
            <ModelStatusIndicator />
            <AcademicDisclaimerBanner compact />
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
