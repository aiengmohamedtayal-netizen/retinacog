import { cn } from "@/lib/cn";

export interface RetinaCogLogoProps {
  compact?: boolean;
  className?: string;
}

/**
 * Original RetinaCog identity mark combining:
 * - Circular retinal optical field segmented into 4 aperture focus arcs (no medical cross)
 * - Inner macular analysis ring
 * - Subtle computational/neural meridian nodes
 * Adapts automatically to dark & light semantic tokens.
 */
export function RetinaCogLogo({ compact = false, className }: RetinaCogLogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 40 40"
        fill="none"
        className={cn(compact ? "h-8 w-8" : "h-9 w-9", "shrink-0")}
        aria-hidden="true"
      >
        <rect
          width="40"
          height="40"
          rx="10"
          className="fill-accent"
        />
        <rect
          x="0.75"
          y="0.75"
          width="38.5"
          height="38.5"
          rx="9.25"
          stroke="var(--primary)"
          strokeOpacity="0.32"
          strokeWidth="1.5"
        />
        <path
          d="M12.5 9.8 A12.5 12.5 0 0 1 27.5 9.8"
          stroke="var(--primary)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M30.2 12.5 A12.5 12.5 0 0 1 30.2 27.5"
          stroke="var(--chart-secondary)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />
        <path
          d="M27.5 30.2 A12.5 12.5 0 0 1 12.5 30.2"
          stroke="var(--primary)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M9.8 27.5 A12.5 12.5 0 0 1 9.8 12.5"
          stroke="var(--chart-secondary)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />
        <circle
          cx="20"
          cy="20"
          r="6"
          stroke="var(--primary)"
          strokeWidth="1.5"
          strokeOpacity="0.55"
        />
        <path
          d="M13.5 24.5 Q17.2 21.8 20 20 Q23.2 18.1 26.8 15"
          stroke="var(--primary)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="13.5" cy="24.5" r="2" fill="var(--chart-secondary)" />
        <circle cx="20" cy="20" r="2.6" fill="var(--primary)" />
        <circle cx="26.8" cy="15" r="2" fill="var(--accent-foreground)" />
      </svg>

      {!compact ? (
        <div className="flex flex-col leading-tight">
          <span
            dir="ltr"
            className="text-base font-bold tracking-tight text-foreground"
          >
            Retina<span className="text-primary">Cog</span>
          </span>
          <span className="text-[11px] font-medium text-muted-foreground">
            تحليل شبكية تجريبي · <bdi dir="ltr">AI315</bdi>
          </span>
        </div>
      ) : (
        <span dir="ltr" className="text-sm font-bold tracking-tight text-foreground">
          Retina<span className="text-primary">Cog</span>
        </span>
      )}
    </div>
  );
}
