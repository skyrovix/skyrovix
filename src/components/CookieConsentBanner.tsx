import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ShieldCheck, X } from "lucide-react";
import { isAdSenseAllowedPath } from "@/lib/adsense";

const CONSENT_STORAGE_KEY = "skyrovix_cookie_consent_v1";

/**
 * Non-intrusive cookie & personalized advertising notice required for
 * Google AdSense transparency and user opt-out disclosure.
 */
export function CookieConsentBanner() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem(CONSENT_STORAGE_KEY);
      if (!saved) {
        setVisible(true);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  if (!visible || !isAdSenseAllowedPath(pathname)) {
    return null;
  }

  const handleChoice = (choice: "accepted" | "essential") => {
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, choice);
    } catch {
      // Ignore storage restrictions
    }
    setVisible(false);
  };

  return (
    <aside
      aria-label="Cookie and Privacy Notice"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-md z-50 rounded-2xl border border-slate-200/90 dark:border-white/15 bg-white/95 dark:bg-[#1e1b22]/95 p-4 shadow-2xl backdrop-blur-xl"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-[#f95c4b]/10 text-[#f95c4b]">
          <ShieldCheck className="size-4" />
        </div>
        <div className="flex-1 space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <div className="flex items-center justify-between gap-2">
            <p className="font-bold text-slate-900 dark:text-white text-[13px]">
              Cookies &amp; Privacy Notice
            </p>
            <button
              type="button"
              onClick={() => handleChoice("essential")}
              aria-label="Dismiss cookie notice"
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>
          <p>
            We use essential cookies for portal security and third-party cookies (including Google AdSense) to improve site experience and display relevant ads. Read our{" "}
            <Link to="/privacy" className="font-semibold text-[#f95c4b] underline hover:opacity-80">
              Privacy Policy
            </Link>{" "}
            and learn{" "}
            <a
              href="https://policies.google.com/technologies/partner-sites"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#f95c4b] underline hover:opacity-80"
            >
              how Google uses data
            </a>
            .
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => handleChoice("accepted")}
              className="rounded-lg bg-[#181619] hover:bg-[#f95c4b] text-white px-3.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer"
            >
              Accept All
            </button>
            <button
              type="button"
              onClick={() => handleChoice("essential")}
              className="rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 hover:bg-slate-100 text-slate-700 dark:text-slate-200 px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer"
            >
              Essential Only
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
