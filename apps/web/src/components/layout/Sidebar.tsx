import { NavLink } from "react-router-dom";
import { AcademicDisclaimerBanner } from "@/components/common/AcademicDisclaimerBanner";
import { RetinaCogLogo } from "@/components/common/RetinaCogLogo";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { Separator } from "@/components/ui/separator";
import { NAV_ITEMS } from "@/config/navigation";
import { ModelStatusIndicator } from "@/features/system-status/components/ModelStatusIndicator";
import { cn } from "@/lib/cn";
import { NavIcon } from "./NavIcon";

export function Sidebar() {
  const workspaceItems = NAV_ITEMS.filter((item) => item.group === "workspace");
  const referenceItems = NAV_ITEMS.filter((item) => item.group === "reference");

  const renderLink = (item: (typeof NAV_ITEMS)[number]) => (
    <NavLink
      key={item.id}
      to={item.path}
      end={item.path === "/"}
      className={({ isActive }) =>
        cn(
          "group flex min-h-[42px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
          isActive
            ? "bg-accent text-accent-foreground border border-primary/20"
            : "text-muted-foreground hover:bg-surface hover:text-foreground border border-transparent",
        )
      }
    >
      <NavIcon name={item.icon} className="h-[18px] w-[18px] shrink-0" />
      <span className="truncate">{item.label}</span>
    </NavLink>
  );

  return (
    <aside
      aria-label="القائمة الجانبية الرئيسية"
      className="fixed inset-y-0 right-0 z-30 hidden w-[260px] flex-col border-l border-border bg-surface-elevated lg:flex"
    >
      <div className="flex h-[72px] items-center border-b border-border-subtle px-5">
        <NavLink
          to="/"
          aria-label="العودة إلى الصفحة الرئيسية — RetinaCog"
          className="rounded-lg focus-visible:outline-2 focus-visible:outline-ring"
        >
          <RetinaCogLogo />
        </NavLink>
      </div>

      <nav aria-label="التنقل الرئيسي" className="flex-1 space-y-5 overflow-y-auto px-3.5 py-5">
        <div className="space-y-1.5">
          <p className="px-3 text-[11px] font-semibold text-muted-foreground">مساحة العمل</p>
          <div className="space-y-1">{workspaceItems.map(renderLink)}</div>
        </div>

        <Separator />

        <div className="space-y-1.5">
          <p className="px-3 text-[11px] font-semibold text-muted-foreground">التوثيق الأكاديمي</p>
          <div className="space-y-1">{referenceItems.map(renderLink)}</div>
        </div>
      </nav>

      <div className="space-y-3 border-t border-border-subtle p-3.5">
        <ModelStatusIndicator />
        <AcademicDisclaimerBanner compact />
        <ThemeToggle variant="segmented" />
      </div>
    </aside>
  );
}
