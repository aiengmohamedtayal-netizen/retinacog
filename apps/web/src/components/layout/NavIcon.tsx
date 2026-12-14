import {
  BrainCircuit,
  Cpu,
  FlaskConical,
  Info,
  LayoutDashboard,
  ScanEye,
} from "lucide-react";
import type { NavIconKey } from "@/config/navigation";

export function NavIcon({ name, className }: { name: NavIconKey; className?: string }) {
  switch (name) {
    case "overview":
      return <LayoutDashboard className={className} aria-hidden="true" />;
    case "analyze":
      return <ScanEye className={className} aria-hidden="true" />;
    case "demo":
      return <FlaskConical className={className} aria-hidden="true" />;
    case "model":
      return <Cpu className={className} aria-hidden="true" />;
    case "methodology":
      return <BrainCircuit className={className} aria-hidden="true" />;
    case "about":
      return <Info className={className} aria-hidden="true" />;
  }
}
