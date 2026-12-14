import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Skyrovix Editorial Studio Hero Canvas (shared across all inner pages)
 * - Warm ivory canvas (#faf8f2 / dark #181619)
 * - Radial coral-amber & rose-violet studio glows
 * - Masked architectural engineering grid & subtle orbital rings
 * - Crisp hairline bottom divider so floating search/content cards pop cleanly
 */
export function AuroraBackground({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative isolate overflow-hidden w-full max-w-full border-b border-[#f95c4b]/12 dark:border-white/10",
        className
      )}
    >
      {/* ── Layer 0: Skyrovix Warm Ivory-to-Coral-Blush Theme Base ── */}
      <div
        className="absolute inset-0 z-0 bg-gradient-to-b from-[#fff5f1] via-[#faf8f2] to-[#faf8f2] dark:from-[#1d1619] dark:via-[#181619] dark:to-[#161418] pointer-events-none"
        aria-hidden="true"
      />

      {/* ── Layer 1: Pure Skyrovix Brand Studio Glows, Engineering Grid & Orbit Rings ── */}
      <div
        className="absolute inset-0 z-0 pointer-events-none overflow-hidden select-none"
        aria-hidden="true"
      >
        {/* Top-center primary Skyrovix Coral glow */}
        <div
          className="absolute -top-28 left-1/2 -translate-x-1/2 w-[380px] sm:w-[760px] h-[280px] sm:h-[360px] rounded-full blur-[85px] sm:blur-[115px] motion-safe:animate-[aura-drift_22s_ease-in-out_infinite_alternate]"
          style={{
            background:
              "radial-gradient(circle at 50% 45%, rgba(249, 92, 75, 0.26) 0%, rgba(238, 149, 144, 0.20) 48%, transparent 80%)",
          }}
        />

        {/* Top-left warm Coral-Rose accent wash */}
        <div
          className="absolute -top-20 -left-20 w-[280px] sm:w-[480px] h-[260px] sm:h-[340px] rounded-full blur-[90px] sm:blur-[120px] motion-safe:animate-[aura-drift_26s_ease-in-out_infinite_alternate-reverse]"
          style={{
            background:
              "radial-gradient(circle at 45% 45%, rgba(249, 92, 75, 0.16) 0%, rgba(238, 149, 144, 0.14) 52%, transparent 82%)",
          }}
        />

        {/* Top-right soft Coral-Blush studio glow */}
        <div
          className="hidden sm:block absolute -top-16 -right-16 w-[460px] h-[340px] rounded-full blur-[110px]"
          style={{
            background:
              "radial-gradient(circle at 55% 45%, rgba(238, 149, 144, 0.22) 0%, rgba(249, 92, 75, 0.10) 54%, transparent 82%)",
          }}
        />

        {/* Crisp Masked Architectural Engineering Grid (Light) */}
        <div
          className="dark:hidden absolute inset-0 opacity-[0.78]"
          style={{
            backgroundImage: `
              linear-gradient(to right, rgba(24, 22, 25, 0.048) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(24, 22, 25, 0.048) 1px, transparent 1px)
            `,
            backgroundSize: "38px 38px",
            maskImage:
              "radial-gradient(ellipse 90% 82% at 50% 42%, black 22%, transparent 86%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 90% 82% at 50% 42%, black 22%, transparent 86%)",
          }}
        />

        {/* Crisp Masked Architectural Engineering Grid (Dark) */}
        <div
          className="hidden dark:block absolute inset-0 opacity-[0.65]"
          style={{
            backgroundImage: `
              linear-gradient(to right, rgba(255, 255, 255, 0.055) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(255, 255, 255, 0.055) 1px, transparent 1px)
            `,
            backgroundSize: "38px 38px",
            maskImage:
              "radial-gradient(ellipse 90% 82% at 50% 42%, black 22%, transparent 86%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 90% 82% at 50% 42%, black 22%, transparent 86%)",
          }}
        />

        {/* Coral Micro-Dots Accent Overlay */}
        <div
          className="absolute inset-0 opacity-[0.62] dark:opacity-[0.4]"
          style={{
            backgroundImage:
              "radial-gradient(circle, rgba(249, 92, 75, 0.30) 1.25px, transparent 1.25px)",
            backgroundSize: "76px 76px",
            maskImage:
              "radial-gradient(ellipse 82% 74% at 50% 44%, black 16%, transparent 82%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 82% 74% at 50% 44%, black 16%, transparent 82%)",
          }}
        />

        {/* Centered Orbital Studio Rings in Pure Skyrovix Coral-Rose-Obsidian Palette */}
        <svg
          viewBox="0 0 900 460"
          fill="none"
          className="hidden sm:block absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[780px] lg:w-[920px] h-[420px] lg:h-[460px] opacity-[0.75] dark:opacity-[0.35]"
        >
          <defs>
            <linearGradient id="skyrovix-inner-orbit" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f95c4b" stopOpacity="0.32" />
              <stop offset="50%" stopColor="#ee9590" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#181619" stopOpacity="0.14" />
            </linearGradient>
          </defs>
          <circle
            cx="450"
            cy="230"
            r="195"
            stroke="url(#skyrovix-inner-orbit)"
            strokeWidth="1.15"
            strokeDasharray="6 6"
          />
          <circle
            cx="450"
            cy="230"
            r="295"
            stroke="url(#skyrovix-inner-orbit)"
            strokeWidth="1"
          />
          <circle cx="255" cy="230" r="3.5" fill="#f95c4b" fillOpacity="0.48" />
          <circle cx="745" cy="230" r="3.5" fill="#181619" fillOpacity="0.24" />
        </svg>

        {/* Bottom Seamless Merge into Website #faf8f2 Canvas */}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#faf8f2] dark:from-[#181619] to-transparent" />
      </div>

      {/* ── Page content cleanly above decorative studio layers ── */}
      <div className="relative z-10 w-full max-w-full min-w-0 h-full flex flex-col justify-between">
        {children}
      </div>
    </div>
  );
}

export { AuroraBackground as AuraBackground };
export default AuroraBackground;

