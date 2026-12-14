import { memo } from "react";
import { cn } from "@/lib/utils";

interface HeroBackdropProps {
  variant?: "desktop" | "mobile";
  className?: string;
}

/**
 * Skyrovix Editorial Hero Backdrop
 * Multi-layered warm canvas with radial coral-amber mesh glows,
 * masked architectural engineering grid, orbital light rings,
 * and subtle grain — GPU-composited without heavy mix-blend washout.
 */
export const HeroBackdrop = memo(function HeroBackdrop({
  variant = "desktop",
  className,
}: HeroBackdropProps) {
  const isMobile = variant === "mobile";

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden select-none z-0",
        className
      )}
    >
      {/* 1. Pure Skyrovix Warm Ivory-Coral Studio Canvas Base */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#fff5f1] via-[#faf8f2] to-[#faf8f2] dark:from-[#1d1619] dark:via-[#181619] dark:to-[#16141a]" />

      {/* 2. Layered Skyrovix Brand Coral-Blush Ambient Glows */}
      {/* Primary Coral Studio Glow (Right / Visual Focal Zone) */}
      <div
        className={cn(
          "absolute rounded-full will-change-transform motion-safe:animate-[aura-drift_22s_ease-in-out_infinite_alternate]",
          isMobile
            ? "-top-16 -right-20 size-[340px] blur-[75px]"
            : "-top-24 right-[-4%] w-[640px] h-[560px] blur-[110px]"
        )}
        style={{
          background:
            "radial-gradient(circle at 45% 45%, rgba(249, 92, 75, 0.25) 0%, rgba(238, 149, 144, 0.16) 45%, transparent 80%)",
        }}
      />

      {/* Secondary Soft Rose Counter-Glow (Lower Left / Bottom Balance) */}
      <div
        className={cn(
          "absolute rounded-full will-change-transform motion-safe:animate-[aura-drift_26s_ease-in-out_infinite_alternate-reverse]",
          isMobile
            ? "top-[42%] -left-24 size-[280px] blur-[75px]"
            : "-bottom-28 -left-20 w-[560px] h-[480px] blur-[115px]"
        )}
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(249, 92, 75, 0.14) 0%, rgba(238, 149, 144, 0.12) 48%, transparent 80%)",
        }}
      />

      {/* Warm Coral-Rose Top Center Balance */}
      {!isMobile && (
        <div
          className="absolute -top-32 left-[28%] w-[520px] h-[360px] rounded-full blur-[120px] opacity-80 dark:opacity-55"
          style={{
            background:
              "radial-gradient(circle at 50% 45%, rgba(238, 149, 144, 0.18) 0%, rgba(249, 92, 75, 0.08) 52%, transparent 82%)",
          }}
        />
      )}

      {/* 3. Masked Architectural Engineering Grid (Light & Dark Modes) */}
      <div
        className="dark:hidden absolute inset-0 opacity-[0.82]"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(24, 22, 25, 0.055) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(24, 22, 25, 0.055) 1px, transparent 1px)
          `,
          backgroundSize: isMobile ? "32px 32px" : "42px 42px",
          maskImage: isMobile
            ? "radial-gradient(ellipse 95% 80% at 50% 38%, black 25%, transparent 85%)"
            : "radial-gradient(ellipse 88% 76% at 62% 45%, black 22%, transparent 82%)",
          WebkitMaskImage: isMobile
            ? "radial-gradient(ellipse 95% 80% at 50% 38%, black 25%, transparent 85%)"
            : "radial-gradient(ellipse 88% 76% at 62% 45%, black 22%, transparent 82%)",
        }}
      />
      <div
        className="hidden dark:block absolute inset-0 opacity-[0.65]"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(255, 255, 255, 0.055) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.055) 1px, transparent 1px)
          `,
          backgroundSize: isMobile ? "32px 32px" : "42px 42px",
          maskImage: isMobile
            ? "radial-gradient(ellipse 95% 80% at 50% 38%, black 25%, transparent 85%)"
            : "radial-gradient(ellipse 88% 76% at 62% 45%, black 22%, transparent 82%)",
          WebkitMaskImage: isMobile
            ? "radial-gradient(ellipse 95% 80% at 50% 38%, black 25%, transparent 85%)"
            : "radial-gradient(ellipse 88% 76% at 62% 45%, black 22%, transparent 82%)",
        }}
      />

      {/* Coral Intersection Micro-Dots Overlay */}
      <div
        className="absolute inset-0 opacity-[0.65] dark:opacity-[0.45]"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(249, 92, 75, 0.28) 1.2px, transparent 1.2px)",
          backgroundSize: isMobile ? "64px 64px" : "84px 84px",
          maskImage: isMobile
            ? "radial-gradient(ellipse 85% 75% at 55% 40%, black 15%, transparent 80%)"
            : "radial-gradient(ellipse 75% 70% at 68% 48%, black 15%, transparent 78%)",
          WebkitMaskImage: isMobile
            ? "radial-gradient(ellipse 85% 75% at 55% 40%, black 15%, transparent 80%)"
            : "radial-gradient(ellipse 75% 70% at 68% 48%, black 15%, transparent 78%)",
        }}
      />

      {/* 4. Subtle Architectural Orbital Rings behind Right Hero Visual (Desktop) */}
      {!isMobile && (
        <svg
          viewBox="0 0 800 800"
          fill="none"
          className="absolute right-[-6%] top-1/2 -translate-y-1/2 w-[720px] xl:w-[800px] h-[720px] xl:h-[800px] opacity-[0.55] dark:opacity-[0.25]"
        >
          <defs>
            <linearGradient id="skyrovix-orbit-coral" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f95c4b" stopOpacity="0.28" />
              <stop offset="50%" stopColor="#ee9590" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#181619" stopOpacity="0.12" />
            </linearGradient>
          </defs>
          <circle
            cx="400"
            cy="400"
            r="225"
            stroke="url(#skyrovix-orbit-coral)"
            strokeWidth="1"
            strokeDasharray="6 6"
          />
          <circle
            cx="400"
            cy="400"
            r="315"
            stroke="url(#skyrovix-orbit-coral)"
            strokeWidth="1"
          />
          <circle
            cx="400"
            cy="400"
            r="385"
            stroke="url(#skyrovix-orbit-coral)"
            strokeWidth="0.75"
            strokeDasharray="3 9"
          />
        </svg>
      )}

      {/* 5. Top Subtle Light Rim & Bottom Ticker Seamless Vignette */}
      <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#faf8f2]/75 dark:from-[#151318]/80 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#faf8f2]/95 dark:from-[#151318]/95 to-transparent" />

      {/* 6. Fine Editorial Grain */}
      <div
        className="absolute inset-0 opacity-[0.022] dark:opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundSize: "160px 160px",
        }}
      />
    </div>
  );
});
