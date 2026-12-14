import { BrainCircuit, Cpu, LayoutDashboard, Menu, ScanEye } from "lucide-react";
import { useState } from "react";
import { NavLink } from "react-router-dom";
import { cn } from "@/lib/cn";
import { MobileMoreSheet } from "./MobileMoreSheet";

export function MobileBottomNav() {
  const [moreOpen, setMoreOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-1 text-[11px] font-medium transition-colors",
      isActive ? "text-primary font-semibold" : "text-muted-foreground hover:text-foreground",
    );

  return (
    <>
      <nav
        aria-label="التنقل السفلي للجوال"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface-elevated/98 backdrop-blur-md pb-safe lg:hidden"
      >
        <div className="mx-auto grid h-[72px] max-w-lg grid-cols-5 items-center px-1.5">
          <NavLink to="/" end className={navLinkClass}>
            <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
            <span className="truncate">الرئيسية</span>
          </NavLink>

          <NavLink to="/model" className={navLinkClass}>
            <Cpu className="h-5 w-5" aria-hidden="true" />
            <span className="truncate">النموذج</span>
          </NavLink>

          <div className="flex flex-col items-center justify-center">
            <NavLink
              to="/analyze"
              aria-label="تحليل صورة قاع عين"
              className={({ isActive }) =>
                cn(
                  "-mt-7 flex h-14 w-14 items-center justify-center rounded-full border-4 border-background bg-primary text-primary-foreground shadow-md transition-transform active:scale-95",
                  isActive ? "ring-2 ring-ring" : "",
                )
              }
            >
              <ScanEye className="h-6 w-6" aria-hidden="true" />
            </NavLink>
            <span className="mt-0.5 text-[11px] font-semibold text-primary">تحليل</span>
          </div>

          <NavLink to="/methodology" className={navLinkClass}>
            <BrainCircuit className="h-5 w-5" aria-hidden="true" />
            <span className="truncate">المنهجية</span>
          </NavLink>

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            aria-label="فتح قائمة المزيد"
            className="flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
            <span className="truncate">المزيد</span>
          </button>
        </div>
      </nav>

      <MobileMoreSheet open={moreOpen} onOpenChange={setMoreOpen} />
    </>
  );
}
