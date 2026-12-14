import { Outlet } from "react-router-dom";
import { MobileBottomNav } from "./MobileBottomNav";
import { Sidebar } from "./Sidebar";
import { TopHeader } from "./TopHeader";

export function AppShell() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a href="#main-content" className="skip-link">
        الانتقال إلى المحتوى الرئيسي
      </a>

      <Sidebar />

      <div className="flex min-h-dvh flex-col lg:pr-[260px]">
        <TopHeader />

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1360px] flex-1 px-4 pt-5 pb-28 sm:px-6 sm:pt-6 lg:px-8 lg:pb-12 focus:outline-none"
        >
          <Outlet />
        </main>
      </div>

      <MobileBottomNav />
    </div>
  );
}
