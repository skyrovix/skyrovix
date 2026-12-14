import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  ExternalLink,
  ArrowRight,
  Lock,
  Sparkles,
  Linkedin,
  Instagram,
  ShieldCheck,
} from "lucide-react";

export const SKYROVIX_SOCIAL_CHANNELS = [
  {
    id: "linkedin" as const,
    name: "LinkedIn",
    handle: "Skyrovix Official",
    description: "Follow for hiring alerts, industry insights & verified alumni stories",
    url: "https://www.linkedin.com/company/skyrovix/",
    cta: "Follow LinkedIn",
    iconBg: "bg-[#0A66C2]",
    ringColor: "border-[#0A66C2]/25 hover:border-[#0A66C2]/60",
  },
  {
    id: "instagram" as const,
    name: "Instagram",
    handle: "@skyrovix",
    description: "Follow for coding tips, project showcases & weekly highlights",
    url: "https://www.instagram.com/skyrovix?igsh=ZXY2ZXdxZTM5czNr",
    cta: "Follow Instagram",
    iconBg: "bg-gradient-to-tr from-[#833ab4] via-[#fd1d1d] to-[#fcb045]",
    ringColor: "border-pink-500/25 hover:border-pink-500/60",
  },
  {
    id: "whatsapp" as const,
    name: "WhatsApp Channel",
    handle: "Skyrovix Community",
    description: "Follow for instant task updates, deadlines & certificate alerts",
    url: "https://whatsapp.com/channel/0029VbD67bgEFeXexEbYGI1f",
    cta: "Join Channel",
    iconBg: "bg-[#25D366]",
    ringColor: "border-emerald-500/25 hover:border-emerald-500/60",
  },
];

type ChannelId = (typeof SKYROVIX_SOCIAL_CHANNELS)[number]["id"];

export interface SocialFollowOnboardingDialogProps {
  open: boolean;
  studentName?: string;
  domainName?: string;
  internId?: string;
  onComplete: () => void;
}

export function SocialFollowOnboardingDialog({
  open,
  studentName,
  domainName,
  internId,
  onComplete,
}: SocialFollowOnboardingDialogProps) {
  const [followed, setFollowed] = useState<Record<ChannelId, boolean>>({
    linkedin: false,
    instagram: false,
    whatsapp: false,
  });

  useEffect(() => {
    if (open) {
      setFollowed({
        linkedin: false,
        instagram: false,
        whatsapp: false,
      });
    }
  }, [open]);

  const completedCount = Object.values(followed).filter(Boolean).length;
  const allCompleted = completedCount === SKYROVIX_SOCIAL_CHANNELS.length;
  const progressPct = Math.round((completedCount / SKYROVIX_SOCIAL_CHANNELS.length) * 100);

  const handleFollowChannel = (channel: (typeof SKYROVIX_SOCIAL_CHANNELS)[number]) => {
    window.open(channel.url, "_blank", "noopener,noreferrer");
    setFollowed((prev) => ({
      ...prev,
      [channel.id]: true,
    }));
  };

  return (
    <Dialog open={open}>
      <DialogContent
        hideCloseButton
        onEscapeKeyDown={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        className="w-[95vw] max-w-[540px] rounded-3xl p-0 overflow-hidden border-[#f95c4b]/25 shadow-2xl bg-background"
      >
        {/* Top Brand Banner */}
        <div className="relative bg-gradient-to-br from-[#181619] via-[#231d24] to-[#181619] px-5 sm:px-6 pt-5 pb-5 text-white overflow-hidden">
          <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-[#f95c4b]/25 blur-2xl" />
          <div className="relative z-10 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge className="rounded-full bg-[#f95c4b]/20 text-[#ee9590] border border-[#f95c4b]/35 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5">
                <Sparkles className="size-3 mr-1 text-[#f95c4b]" />
                Application Submitted · Final Step
              </Badge>
              {internId && (
                <span className="rounded-lg bg-white/10 border border-white/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white/90">
                  {internId}
                </span>
              )}
            </div>

            <DialogHeader className="text-left space-y-1">
              <DialogTitle className="text-lg sm:text-xl font-extrabold text-white leading-snug">
                Follow Our 3 Official Channels to Open Your Dashboard
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {studentName ? `Great job, ${studentName}! ` : "Great job! "}
                Your {domainName ? <strong>{domainName}</strong> : "internship"} application is confirmed. Follow Skyrovix on LinkedIn, Instagram &amp; WhatsApp Channel below so you don&apos;t miss task updates or certificate announcements.
              </DialogDescription>
            </DialogHeader>

            {/* Progress Bar */}
            <div className="pt-1.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-slate-300">
                  Onboarding Progress ({completedCount} / {SKYROVIX_SOCIAL_CHANNELS.length})
                </span>
                <span className={allCompleted ? "text-emerald-400" : "text-[#ee9590]"}>
                  {allCompleted ? "All Completed ✓" : `${SKYROVIX_SOCIAL_CHANNELS.length - completedCount} left`}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    allCompleted
                      ? "bg-gradient-to-r from-emerald-400 to-teal-400"
                      : "bg-gradient-to-r from-[#f95c4b] to-amber-400"
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Channel Action Cards */}
        <div className="p-5 sm:p-6 space-y-3 bg-[#faf8f2] dark:bg-background">
          {SKYROVIX_SOCIAL_CHANNELS.map((ch) => {
            const isDone = followed[ch.id];
            return (
              <div
                key={ch.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border p-3.5 transition-all ${
                  isDone
                    ? "bg-emerald-50/80 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700/60 shadow-2xs"
                    : `bg-white dark:bg-white/[0.03] ${ch.ringColor} shadow-2xs`
                }`}
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div
                    className={`grid size-10 shrink-0 place-items-center rounded-xl text-white shadow-sm ${
                      isDone ? "bg-emerald-600" : ch.iconBg
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="size-5" />
                    ) : ch.id === "linkedin" ? (
                      <Linkedin className="size-5" />
                    ) : ch.id === "instagram" ? (
                      <Instagram className="size-5" />
                    ) : (
                      <svg className="size-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.458 5.704 1.46h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                      </svg>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-extrabold text-foreground">{ch.name}</p>
                      <span className="text-[10px] font-semibold text-muted-foreground truncate">
                        {ch.handle}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                      {ch.description}
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleFollowChannel(ch)}
                  className={`w-full sm:w-auto shrink-0 rounded-xl h-9 px-3.5 text-xs font-bold border-0 cursor-pointer transition-all ${
                    isDone
                      ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                      : `${ch.iconBg} text-white hover:opacity-95 shadow-sm`
                  }`}
                >
                  {isDone ? (
                    <>
                      <CheckCircle2 className="size-3.5 mr-1.5" />
                      Followed
                    </>
                  ) : (
                    <>
                      {ch.cta}
                      <ExternalLink className="size-3.5 ml-1.5" />
                    </>
                  )}
                </Button>
              </div>
            );
          })}

          <div className="pt-2 space-y-2.5">
            <Button
              type="button"
              disabled={!allCompleted}
              onClick={onComplete}
              className={`w-full h-11 rounded-2xl text-xs sm:text-sm font-extrabold border-0 transition-all ${
                allCompleted
                  ? "bg-gradient-to-r from-[#f95c4b] to-[#ea4836] hover:opacity-95 text-white shadow-lg shadow-[#f95c4b]/25 cursor-pointer"
                  : "bg-slate-200 dark:bg-white/10 text-slate-500 dark:text-slate-400 cursor-not-allowed"
              }`}
            >
              {allCompleted ? (
                <>
                  Continue to Student Dashboard
                  <ArrowRight className="size-4 ml-2" />
                </>
              ) : (
                <>
                  <Lock className="size-4 mr-2" />
                  Follow All 3 Channels to Unlock Dashboard ({completedCount}/3)
                </>
              )}
            </Button>

            <p className="text-[11px] text-center text-muted-foreground flex items-center justify-center gap-1.5">
              <ShieldCheck className="size-3.5 text-[#f95c4b] shrink-0" />
              Click each button above to follow on LinkedIn, Instagram &amp; WhatsApp Channel.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
