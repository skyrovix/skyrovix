import React, { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Award,
  BadgeCheck,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Crown,
  ExternalLink,
  Flame,
  Gift,
  Instagram,
  Layers,
  Linkedin,
  Link2,
  Loader2,
  Lock,
  Medal,
  MessageCircle,
  Percent,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
  Trophy,
  Upload,
  Users,
  Wallet,
  XCircle,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  getEarnLearnDashboardFn,
  redeemRewardFn,
  submitPointsClaimRequestFn,
  submitSocialPromotionFn,
} from "@/lib/earn-learn";
import { supabase } from "@/lib/db-client";
import { getPublicSiteUrl } from "@/lib/constants";

interface EarnLearnViewProps {
  userId: string;
  fullName?: string;
}

type EarnLearnTab =
  | "overview"
  | "referrals"
  | "wallet"
  | "social"
  | "rewards"
  | "leaderboard";

const REFERRAL_STEP_LABELS = [
  "Link Clicked",
  "Registered",
  "Applied",
  "Under Review",
  "Approved",
  "Started",
  "Completed",
  "Credited",
];

const ALL_ACHIEVEMENT_BADGES = [
  { id: "First Referral", title: "First Referral", desc: "Completed 1 verified referral", icon: Users },
  { id: "5 Referrals Completed", title: "5 Referrals", desc: "Reached 5 verified referrals", icon: Flame },
  { id: "10 Referrals Completed", title: "10 Referrals", desc: "Reached 10 verified referrals", icon: Zap },
  { id: "25 Referrals Completed", title: "25 Referrals", desc: "Master referrer with 25+ joins", icon: Crown },
  { id: "Social Promoter", title: "Social Promoter", desc: "Approved LinkedIn or Instagram post", icon: Share2 },
  { id: "Top Referrer", title: "Top Referrer", desc: "Earned 500+ cumulative points", icon: Trophy },
  { id: "Skyrovix Ambassador", title: "Skyrovix Ambassador", desc: "10+ referrals & 500+ points", icon: Award },
];

export function EarnLearnView({ userId, fullName }: EarnLearnViewProps) {
  const qc = useQueryClient();
  const [subTab, setSubTab] = useState<EarnLearnTab>("overview");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Wallet claim state
  const [claimPoints, setClaimPoints] = useState("1000");
  const [claimTitle, setClaimTitle] = useState("50% Discount Voucher");
  const [claimNote, setClaimNote] = useState("");
  const [submittingClaim, setSubmittingClaim] = useState(false);

  // Social promotion form state
  const [liPostUrl, setLiPostUrl] = useState("");
  const [liNotes, setLiNotes] = useState("");
  const [submittingLi, setSubmittingLi] = useState(false);

  const [igPostUrl, setIgPostUrl] = useState("");
  const [igNotes, setIgNotes] = useState("");
  const [igScreenshot, setIgScreenshot] = useState<File | null>(null);
  const [igPreviewUrl, setIgPreviewUrl] = useState<string | null>(null);
  const [submittingIg, setSubmittingIg] = useState(false);

  // Filters
  const [refFilter, setRefFilter] = useState<"all" | "pending" | "approved" | "points_credited" | "flagged">("all");
  const [txFilter, setTxFilter] = useState<string>("all");

  // Reward redeem state
  const [redeemingId, setRedeemingId] = useState<string | null>(null);
  const [leaderboardMode, setLeaderboardMode] = useState<"all_time" | "monthly">("all_time");

  const handleSelectIgScreenshot = (file: File | null) => {
    if (igPreviewUrl) {
      URL.revokeObjectURL(igPreviewUrl);
      setIgPreviewUrl(null);
    }
    if (!file) {
      setIgScreenshot(null);
      return;
    }
    const allowedTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      toast.error("Please upload a valid PNG, JPG, or WEBP screenshot");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Screenshot must be 5MB or smaller");
      return;
    }
    setIgScreenshot(file);
    setIgPreviewUrl(URL.createObjectURL(file));
  };

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["earn-learn-dashboard", userId],
    enabled: !!userId,
    queryFn: () => getEarnLearnDashboardFn({ data: { userId, fullName } }),
    staleTime: 10000,
  });

  const siteOrigin = useMemo(() => {
    if (typeof window !== "undefined") return window.location.origin;
    return getPublicSiteUrl();
  }, []);

  const referralUrl = data?.standardCode?.code
    ? `${siteOrigin}/internship?ref=${encodeURIComponent(data.standardCode.code)}`
    : `${siteOrigin}/internship`;

  const highPoint50Url = data?.highPoint50Code?.code
    ? `${siteOrigin}/internship?ref=${encodeURIComponent(data.highPoint50Code.code)}`
    : null;

  const copyText = async (text: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(`${label} copied!`);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  const shareText = (code: string, url: string, discountPct: number) =>
    `Join Skyrovix Virtual Internships with my referral code ${code} and get ${discountPct}% OFF! Apply here: ${url}`;

  const openShare = (channel: "whatsapp" | "telegram" | "linkedin", code: string, url: string, discountPct: number) => {
    const msg = shareText(code, url, discountPct);
    const encUrl = encodeURIComponent(url);
    const encMsg = encodeURIComponent(msg);
    if (channel === "whatsapp") {
      window.open(`https://wa.me/?text=${encMsg}`, "_blank", "noopener,noreferrer");
    } else if (channel === "telegram") {
      window.open(`https://t.me/share/url?url=${encUrl}&text=${encMsg}`, "_blank", "noopener,noreferrer");
    } else if (channel === "linkedin") {
      window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encUrl}`, "_blank", "noopener,noreferrer");
    }
  };

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    const pts = Math.floor(Number(claimPoints) || 0);
    if (!pts || pts <= 0) return toast.error("Enter valid points to claim");
    if (!claimTitle.trim()) return toast.error("Please select or enter a reward title");
    setSubmittingClaim(true);
    try {
      await submitPointsClaimRequestFn({
        data: {
          userId,
          pointsToClaim: pts,
          rewardTitle: claimTitle.trim(),
          studentNote: claimNote.trim() || undefined,
        },
      });
      toast.success("Reward claim request submitted for admin approval!");
      setClaimNote("");
      await qc.invalidateQueries({ queryKey: ["earn-learn-dashboard", userId] });
    } catch (err: any) {
      toast.error(err?.message || "Failed to submit claim request");
    } finally {
      setSubmittingClaim(false);
    }
  };

  const handleSubmitSocial = async (platform: "linkedin" | "instagram") => {
    if (platform === "linkedin") {
      if (!liPostUrl.trim()) return toast.error("Please paste your LinkedIn post URL");
      setSubmittingLi(true);
      try {
        await submitSocialPromotionFn({
          data: {
            userId,
            platform: "linkedin",
            postUrl: liPostUrl.trim(),
            captionNotes: liNotes.trim() || undefined,
          },
        });
        toast.success("LinkedIn post submitted for admin verification!");
        setLiPostUrl("");
        setLiNotes("");
        await qc.invalidateQueries({ queryKey: ["earn-learn-dashboard", userId] });
      } catch (err: any) {
        toast.error(err?.message || "Submission failed");
      } finally {
        setSubmittingLi(false);
      }
      return;
    }

    if (!igPostUrl.trim() && !igScreenshot) {
      return toast.error("Please enter your Instagram post URL or upload a screenshot");
    }
    setSubmittingIg(true);
    try {
      let screenshotUrl: string | undefined;
      if (igScreenshot) {
        const ext = (igScreenshot.name.split(".").pop() || "png").replace(/[^a-zA-Z0-9]/g, "") || "png";
        const path = `social-promotions/${userId}/${Date.now()}_ig.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("payment-screenshots")
          .upload(path, igScreenshot, { upsert: true });
        if (upErr) throw new Error(`Screenshot upload failed: ${upErr.message}`);
        const { data: pubData } = supabase.storage.from("payment-screenshots").getPublicUrl(path);
        screenshotUrl = pubData.publicUrl;
      }

      await submitSocialPromotionFn({
        data: {
          userId,
          platform: "instagram",
          postUrl: igPostUrl.trim() || undefined,
          screenshotUrl,
          captionNotes: igNotes.trim() || undefined,
        },
      });
      toast.success("Instagram promotion submitted for verification!");
      setIgPostUrl("");
      setIgNotes("");
      handleSelectIgScreenshot(null);
      await qc.invalidateQueries({ queryKey: ["earn-learn-dashboard", userId] });
    } catch (err: any) {
      toast.error(err?.message || "Instagram submission failed");
    } finally {
      setSubmittingIg(false);
    }
  };

  const handleRedeemReward = async (rewardId: string) => {
    setRedeemingId(rewardId);
    try {
      const res = await redeemRewardFn({ data: { userId, rewardId } });
      toast.success(`Redeemed! Your coupon code is ${res.couponCode}`, { duration: 6000 });
      await qc.invalidateQueries({ queryKey: ["earn-learn-dashboard", userId] });
    } catch (err: any) {
      toast.error(err?.message || "Could not redeem reward");
    } finally {
      setRedeemingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <Loader2 className="size-8 animate-spin text-[#f95c4b]" />
        <p className="text-xs font-semibold text-muted-foreground">Loading Earn &amp; Learn Hub...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-3xl border border-destructive/20 bg-white/70 p-8 text-center space-y-3">
        <XCircle className="size-10 text-destructive mx-auto" />
        <h3 className="font-bold text-foreground">Unable to Load Earn &amp; Learn</h3>
        <p className="text-xs text-muted-foreground max-w-md mx-auto">
          {(error as any)?.message || "Please try refreshing the dashboard."}
        </p>
        <Button size="sm" onClick={() => refetch()} className="brand-gradient text-white rounded-xl">
          Retry
        </Button>
      </div>
    );
  }

  const {
    settings,
    summary,
    standardCode,
    highPoint50Code,
    highPointProgress,
    referrals,
    socialCampaigns,
    socialPromotions,
    transactions,
    rewards,
    rewardClaims,
    vouchers = [],
    discountTiers,
    badges,
    achievementProgress = [],
    myRank,
    leaderboardAllTime,
    leaderboardMonthly,
  } = data;

  const filteredReferrals = (referrals || []).filter((r: any) => {
    if (refFilter === "all") return true;
    if (refFilter === "flagged") return ["flagged", "rejected", "duplicate_blocked"].includes(r.status);
    if (refFilter === "approved") return ["approved", "started", "completed"].includes(r.status);
    if (refFilter === "pending") return ["clicked", "signed_up", "applied", "pending_review"].includes(r.status);
    return r.status === refFilter;
  });

  const filteredTransactions = (transactions || []).filter((tx: any) =>
    txFilter === "all" ? true : String(tx.tx_type || "").toLowerCase() === txFilter
  );

  const liCampaign = socialCampaigns?.find((c: any) => c.platform === "linkedin");
  const igCampaign = socialCampaigns?.find((c: any) => c.platform === "instagram");
  const liPromo = socialPromotions?.find((p: any) => p.platform === "linkedin");
  const igPromo = socialPromotions?.find((p: any) => p.platform === "instagram");

  const liCampaignUrl = liCampaign?.tracking_slug
    ? `${siteOrigin}/internship?c=${encodeURIComponent(liCampaign.tracking_slug)}&platform=linkedin&ref=${encodeURIComponent(standardCode?.code || "")}`
    : referralUrl;
  const igCampaignUrl = igCampaign?.tracking_slug
    ? `${siteOrigin}/internship?c=${encodeURIComponent(igCampaign.tracking_slug)}&platform=instagram&ref=${encodeURIComponent(standardCode?.code || "")}`
    : referralUrl;

  const totalCampaignVerified =
    Number(liCampaign?.verified_joins || 0) + Number(igCampaign?.verified_joins || 0);
  const pct50 = Math.min(100, Math.round((totalCampaignVerified / 50) * 100));
  const pct100 = Math.min(100, Math.round((totalCampaignVerified / 100) * 100));

  const tabs: Array<{ id: EarnLearnTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "overview", label: "Overview & Code", icon: Sparkles },
    { id: "referrals", label: `Referrals (${referrals.length})`, icon: Users },
    { id: "wallet", label: `Wallet (${summary.availablePoints} pts)`, icon: Wallet },
    { id: "social", label: "Social & Campaigns", icon: Share2 },
    { id: "rewards", label: "Rewards & Discounts", icon: Store },
    { id: "leaderboard", label: "Leaderboard", icon: Trophy },
  ];

  const activeLeaderboard = leaderboardMode === "all_time" ? leaderboardAllTime : leaderboardMonthly;

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* ─── Premium Banner Header ─── */}
      <div className="relative overflow-hidden rounded-3xl border border-border/40 bg-gradient-to-br from-[#181619] via-[#241f29] to-[#07284a] p-6 sm:p-8 text-white shadow-xl">
        <div className="absolute -right-14 -top-14 size-56 rounded-full bg-[#f95c4b]/20 blur-3xl pointer-events-none" />
        <div className="absolute -left-12 -bottom-12 size-44 rounded-full bg-amber-400/15 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-[#f95c4b] hover:bg-[#f95c4b] text-white border-0 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5">
                Skyrovix Earn &amp; Learn
              </Badge>
              <Badge className="bg-white/10 text-amber-300 border border-white/15 text-[10px] font-bold px-2.5 py-0.5">
                +{settings.referral_points_reward} Points / Referral
              </Badge>
              <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/20 text-[10px] font-bold px-2.5 py-0.5">
                Your Rank #{myRank}
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight">
              Refer Peers. Promote Skyrovix. Unlock up to 50% OFF &amp; Free Internships.
            </h1>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
              Share your unique referral code with friends, post about Skyrovix on LinkedIn &amp; Instagram, collect verified points, and redeem instant discount vouchers.
            </p>
          </div>

          <div className="shrink-0 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md p-4 sm:p-5 min-w-[230px] space-y-2">
            <span className="text-[10px] uppercase tracking-wider font-bold text-white/70 block">
              Your Unique Referral Code
            </span>
            <div className="flex items-center justify-between gap-2 rounded-xl bg-black/30 px-3 py-2 border border-white/10">
              <span className="font-mono text-base sm:text-lg font-black tracking-wider text-amber-300 truncate">
                {standardCode?.code || "GENERATING"}
              </span>
              {standardCode?.code && (
                <button
                  type="button"
                  onClick={() => copyText(standardCode.code, "hero-code", "Referral code")}
                  className="rounded-lg bg-white/15 hover:bg-white/25 p-1.5 text-white transition cursor-pointer shrink-0"
                  title="Copy referral code"
                >
                  {copiedKey === "hero-code" ? <Check className="size-4 text-emerald-300" /> : <Copy className="size-4" />}
                </button>
              )}
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => copyText(referralUrl, "hero-link", "Referral link")}
              className="w-full brand-gradient text-white border-0 rounded-xl h-9 text-xs font-bold gap-1.5 cursor-pointer"
            >
              {copiedKey === "hero-link" ? <Check className="size-3.5" /> : <Link2 className="size-3.5" />}
              Copy Referral Link
            </Button>
          </div>
        </div>
      </div>

      {/* ─── KPI Cards Grid ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-border/50 bg-white/80 dark:bg-slate-900/60 p-4 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Total Earned</span>
            <Coins className="size-4 text-amber-500" />
          </div>
          <p className="text-2xl font-black text-foreground">{summary.totalReferralPoints} <span className="text-xs font-semibold text-muted-foreground">pts</span></p>
          <p className="text-[11px] text-emerald-600 font-semibold">
            {summary.availablePoints} available · {summary.pendingPoints} pending
          </p>
        </div>

        <div className="rounded-2xl border border-border/50 bg-white/80 dark:bg-slate-900/60 p-4 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Referrals</span>
            <Users className="size-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-foreground">{summary.totalReferrals}</p>
          <p className="text-[11px] text-muted-foreground">
            <span className="font-bold text-emerald-600">{summary.successfulReferrals}</span> verified ·{" "}
            <span className="font-bold text-amber-600">{summary.inProgressReferrals + summary.pendingReferrals}</span> active
          </p>
        </div>

        <div className="rounded-2xl border border-border/50 bg-white/80 dark:bg-slate-900/60 p-4 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Your Discount Tier</span>
            <Percent className="size-4 text-[#f95c4b]" />
          </div>
          <p className="text-2xl font-black text-[#f95c4b]">{summary.currentDiscountPct}% OFF</p>
          <p className="text-[11px] font-semibold text-muted-foreground truncate">
            {summary.currentDiscountTierName}
          </p>
        </div>

        <div className="rounded-2xl border border-border/50 bg-white/80 dark:bg-slate-900/60 p-4 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Conversion &amp; Store</span>
            <Gift className="size-4 text-purple-600" />
          </div>
          <p className="text-2xl font-black text-foreground">{summary.conversionRatePct}%</p>
          <p className="text-[11px] text-muted-foreground">
            <span className="font-bold text-purple-600">{summary.availableRewardsCount}</span> rewards ready to claim
          </p>
        </div>
      </div>

      {/* ─── Responsive Sub-Tabs Bar ─── */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                active
                  ? "brand-gradient text-white border-transparent shadow-md shadow-[#f95c4b]/20"
                  : "bg-white/70 dark:bg-slate-900/50 text-muted-foreground border-border/60 hover:text-foreground hover:bg-white"
              }`}
            >
              <Icon className="size-3.5 shrink-0" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ═══════════════════════════════════════════════ */}
      {/* TAB 1: OVERVIEW & REFERRAL CODE + SYSTEM 1 50%  */}
      {/* ═══════════════════════════════════════════════ */}
      {subTab === "overview" && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-5 min-w-0">
            {/* Share Referral Card */}
            <div className="rounded-3xl border border-border/50 bg-white/85 dark:bg-slate-900/60 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                    <Share2 className="size-4 text-[#f95c4b]" /> Share &amp; Invite New Students
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    New students get <strong className="text-foreground">{settings.new_student_discount_pct}% OFF</strong> on their internship fee, and you earn{" "}
                    <strong className="text-emerald-600">+{settings.referral_points_reward} pts</strong> when they complete the qualifying milestone!
                  </p>
                </div>
                <Badge variant="outline" className="text-[10px] font-bold">
                  Qualifies at: {String(settings.qualifying_action).replace(/_/g, " ")}
                </Badge>
              </div>

              <div className="rounded-2xl bg-muted/40 border border-border/60 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs font-mono text-foreground truncate">{referralUrl}</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => copyText(referralUrl, "ov-link", "Referral link")}
                  className="rounded-xl text-xs font-bold shrink-0 gap-1.5"
                >
                  {copiedKey === "ov-link" ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                  Copy Link
                </Button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => openShare("whatsapp", standardCode?.code || "", referralUrl, settings.new_student_discount_pct)}
                  className="rounded-xl h-10 text-xs font-bold border-emerald-200 text-emerald-700 hover:bg-emerald-50 gap-1.5"
                >
                  <MessageCircle className="size-3.5" /> WhatsApp
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => openShare("telegram", standardCode?.code || "", referralUrl, settings.new_student_discount_pct)}
                  className="rounded-xl h-10 text-xs font-bold border-sky-200 text-sky-700 hover:bg-sky-50 gap-1.5"
                >
                  <Send className="size-3.5" /> Telegram
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => openShare("linkedin", standardCode?.code || "", referralUrl, settings.new_student_discount_pct)}
                  className="rounded-xl h-10 text-xs font-bold border-blue-200 text-blue-700 hover:bg-blue-50 gap-1.5"
                >
                  <Linkedin className="size-3.5" /> LinkedIn
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => copyText(shareText(standardCode?.code || "", referralUrl, settings.new_student_discount_pct), "ig-bio", "Instagram bio/caption")}
                  className="rounded-xl h-10 text-xs font-bold border-pink-200 text-pink-700 hover:bg-pink-50 gap-1.5"
                >
                  <Instagram className="size-3.5" /> Instagram
                </Button>
              </div>
            </div>

            {/* Conversion & Referral Stats */}
            <div className="rounded-3xl border border-border/50 bg-white/85 dark:bg-slate-900/60 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                  <TrendingUp className="size-4 text-blue-600" /> Referral Conversion Progress
                </h3>
                <span className="text-xs font-bold text-emerald-600">
                  {summary.successfulReferrals} / {summary.totalReferrals} Credited
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full brand-gradient transition-all duration-500"
                  style={{ width: `${summary.conversionRatePct}%` }}
                />
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-3">
                  <p className="text-lg font-black text-emerald-700">{summary.successfulReferrals}</p>
                  <p className="text-[11px] font-semibold text-emerald-800/80">Successful</p>
                </div>
                <div className="rounded-2xl bg-blue-500/10 border border-blue-500/20 p-3">
                  <p className="text-lg font-black text-blue-700">{summary.inProgressReferrals}</p>
                  <p className="text-[11px] font-semibold text-blue-800/80">In Progress</p>
                </div>
                <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 p-3">
                  <p className="text-lg font-black text-amber-700">{summary.pendingReferrals}</p>
                  <p className="text-[11px] font-semibold text-amber-800/80">Pending</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: SYSTEM 1 (High-Point 50% Discount Special Referral Code) & Recent Claim History */}
          <div className="lg:col-span-5 space-y-5 min-w-0">
            <div className={`rounded-3xl border p-5 sm:p-6 shadow-xs space-y-4 ${
              highPointProgress.eligible
                ? "border-amber-400/50 bg-gradient-to-br from-amber-50/90 via-white to-orange-50/60"
                : "border-border/50 bg-white/85 dark:bg-slate-900/60"
            }`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Badge className={`text-[10px] font-black uppercase border-0 mb-1.5 ${
                    highPointProgress.eligible ? "bg-amber-500 text-white" : "bg-muted text-muted-foreground"
                  }`}>
                    {highPointProgress.eligible ? "Unlocked: System 1 VIP Offer" : "High-Point Milestone"}
                  </Badge>
                  <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                    <Crown className="size-4 text-amber-500" /> {settings.high_point_discount_pct}% New Student Referral Code
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Reach <strong className="text-foreground">{highPointProgress.threshold} earned points</strong> to unlock a special VIP referral code granting <strong className="text-[#f95c4b]">{settings.high_point_discount_pct}% OFF</strong> to every new friend you invite!
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-muted-foreground">Eligibility Progress</span>
                  <span className="text-foreground">{highPointProgress.current} / {highPointProgress.threshold} pts ({highPointProgress.pct}%)</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-[#f95c4b] transition-all duration-500"
                    style={{ width: `${highPointProgress.pct}%` }}
                  />
                </div>
              </div>

              {highPointProgress.eligible && highPoint50Code ? (
                <div className="rounded-2xl border border-amber-300 bg-white/90 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-amber-700 block">Your 50% VIP Code</span>
                      <span className="font-mono text-lg font-black text-[#181619]">{highPoint50Code.code}</span>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => copyText(highPoint50Code.code, "vip-50-code", "50% VIP Referral Code")}
                      className="rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold gap-1"
                    >
                      {copiedKey === "vip-50-code" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                      Copy
                    </Button>
                  </div>
                  {highPoint50Url && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => copyText(highPoint50Url, "vip-50-url", "50% VIP Referral Link")}
                      className="w-full rounded-xl text-xs font-bold border-amber-300 text-amber-800 hover:bg-amber-50 gap-1.5"
                    >
                      <Link2 className="size-3.5" /> Copy 50% Discount Invite Link
                    </Button>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-border/70 bg-muted/30 p-3 flex items-center gap-2.5 text-xs text-muted-foreground">
                  <Lock className="size-4 shrink-0 text-amber-500" />
                  <span>
                    Earn <strong>{Math.max(0, highPointProgress.threshold - highPointProgress.current)} more points</strong> via referrals or LinkedIn/Instagram promotions to unlock your 50% invite code.
                  </span>
                </div>
              )}
            </div>

            {/* Claim History Mini Box */}
            <div className="rounded-3xl border border-border/50 bg-white/85 dark:bg-slate-900/60 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-foreground flex items-center gap-2">
                  <Gift className="size-4 text-purple-600" /> Recent Claims &amp; Vouchers
                </h3>
                <button
                  type="button"
                  onClick={() => setSubTab("wallet")}
                  className="text-xs font-bold text-[#f95c4b] hover:underline cursor-pointer"
                >
                  View All
                </button>
              </div>
              {rewardClaims.length === 0 ? (
                <p className="text-xs text-muted-foreground py-3">
                  No reward claims yet. Reach {settings.min_claim_points} available points to claim rewards or vouchers!
                </p>
              ) : (
                <div className="space-y-2">
                  {rewardClaims.slice(0, 3).map((cl: any) => (
                    <div key={cl.id} className="rounded-xl border border-border/50 bg-muted/20 p-2.5 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-foreground truncate">{cl.reward_title}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {cl.points_spent} pts {cl.generated_coupon_code ? `· Code: ${cl.generated_coupon_code}` : ""}
                        </p>
                      </div>
                      <Badge variant="outline" className="text-[10px] capitalize shrink-0">{cl.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════ */}
      {/* TAB 2: 8-STEP REFERRAL PROGRESS TRACKING        */}
      {/* ═══════════════════════════════════════════════ */}
      {subTab === "referrals" && (
        <div className="rounded-3xl border border-border/50 bg-white/85 dark:bg-slate-900/60 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-foreground">Referred Students Progress Tracker</h3>
              <p className="text-xs text-muted-foreground">
                8-stage lifecycle tracking. Points ({settings.referral_points_reward} pts + admin bonus) credit automatically once each referral completes the qualifying milestone.
              </p>
            </div>
            {referrals.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "all", label: "All" },
                  { id: "pending", label: "Pending" },
                  { id: "approved", label: "Approved" },
                  { id: "points_credited", label: "Credited" },
                  { id: "flagged", label: "Flagged" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setRefFilter(f.id as any)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                      refFilter === f.id
                        ? "bg-[#f95c4b] text-white shadow-2xs"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {filteredReferrals.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/60 bg-muted/20 py-12 px-4 text-center space-y-2.5">
              <Users className="size-10 text-muted-foreground/40 mx-auto" />
              <p className="font-bold text-sm text-foreground">
                {referrals.length === 0 ? "No Referrals Tracked Yet" : "No Referrals in This Filter"}
              </p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                {referrals.length === 0
                  ? <>Share your referral code <strong className="font-mono">{standardCode?.code}</strong> with classmates to start tracking signups and earning points.</>
                  : "Try selecting another filter or invite more classmates."}
              </p>
              <Button size="sm" onClick={() => (referrals.length === 0 ? setSubTab("overview") : setRefFilter("all"))} className="brand-gradient text-white rounded-xl text-xs font-bold">
                {referrals.length === 0 ? "Share Your Referral Link" : "Show All Referrals"}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredReferrals.map((ref: any) => {
                const step = Math.min(8, Math.max(1, Number(ref.progress_step || 1)));
                const pct = ref.status === "rejected" ? 0 : Math.round((step / 8) * 100);
                return (
                  <div key={ref.id} className="rounded-2xl border border-border/60 bg-background/60 p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-foreground">{ref.display_name}</span>
                          <Badge variant="outline" className="text-[10px] capitalize">
                            {ref.source_platform || "direct"}
                          </Badge>
                          <Badge className={`text-[10px] border-0 capitalize ${
                            ref.status === "points_credited"
                              ? "bg-emerald-500/15 text-emerald-700"
                              : ref.status === "rejected" || ref.status === "flagged"
                              ? "bg-red-500/15 text-red-700"
                              : "bg-blue-500/15 text-blue-700"
                          }`}>
                            {String(ref.status).replace(/_/g, " ")}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Joined {new Date(ref.created_at).toLocaleDateString()} · Program:{" "}
                          <span className="font-semibold text-foreground">{ref.applied_program || ref.app_domain || "Not applied yet"}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-3 text-xs shrink-0">
                        <div className="text-right">
                          <span className="text-[10px] uppercase text-muted-foreground block font-bold">Earned</span>
                          <span className="font-black text-emerald-600">+{ref.points_earned || 0} pts</span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] uppercase text-muted-foreground block font-bold">Pending</span>
                          <span className="font-black text-amber-600">{ref.pending_points || 0} pts</span>
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span className="text-muted-foreground">Stage {step} of 8: {REFERRAL_STEP_LABELS[step - 1]}</span>
                        <span className="font-bold text-foreground">{pct}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${
                            ref.status === "rejected" ? "bg-red-500" : "brand-gradient"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="grid grid-cols-4 sm:grid-cols-8 gap-1 pt-1">
                        {REFERRAL_STEP_LABELS.map((lbl, idx) => {
                          const done = step >= idx + 1 && ref.status !== "rejected";
                          return (
                            <div
                              key={lbl}
                              className={`rounded-md px-1.5 py-1 text-[9px] font-bold text-center truncate border ${
                                done
                                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700"
                                  : "bg-muted/30 border-transparent text-muted-foreground/70"
                              }`}
                              title={lbl}
                            >
                              {idx + 1}. {lbl}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════ */}
      {/* TAB 3: POINTS WALLET, CLAIM REQUEST & LEDGER    */}
      {/* ═══════════════════════════════════════════════ */}
      {subTab === "wallet" && (
        <div className="space-y-5">
          {/* Wallet Balances */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: "Total Earned", val: summary.totalReferralPoints, cls: "text-foreground" },
              { label: "Available", val: summary.availablePoints, cls: "text-emerald-600" },
              { label: "Pending", val: summary.pendingPoints, cls: "text-amber-600" },
              { label: "Redeemed", val: summary.redeemedPoints, cls: "text-blue-600" },
              { label: "Expired", val: summary.expiredPoints, cls: "text-muted-foreground" },
            ].map((b) => (
              <div key={b.label} className="rounded-2xl border border-border/50 bg-white/85 dark:bg-slate-900/60 p-4 text-center shadow-xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">{b.label}</span>
                <p className={`text-xl sm:text-2xl font-black mt-1 ${b.cls}`}>{b.val}</p>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-12 gap-5">
            {/* Claim Reward Form */}
            <form onSubmit={handleSubmitClaim} className="lg:col-span-5 rounded-3xl border border-border/50 bg-white/85 dark:bg-slate-900/60 p-5 sm:p-6 shadow-xs space-y-4">
              <div>
                <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                  <Gift className="size-4 text-[#f95c4b]" /> Claim Reward Points
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Minimum <strong>{settings.min_claim_points} available points</strong> required. Approved claims issue a verified Skyrovix voucher code.
                </p>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold">Points to Claim</Label>
                <Input
                  type="number"
                  min={settings.min_claim_points}
                  max={Math.max(settings.min_claim_points, summary.availablePoints)}
                  value={claimPoints}
                  onChange={(e) => setClaimPoints(e.target.value)}
                  className="rounded-xl h-10"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold">Reward Selection</Label>
                <Input
                  value={claimTitle}
                  onChange={(e) => setClaimTitle(e.target.value)}
                  placeholder="e.g. 50% Discount Voucher / Free Internship Certificate"
                  className="rounded-xl h-10"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold">Optional Note</Label>
                <Textarea
                  rows={2}
                  value={claimNote}
                  onChange={(e) => setClaimNote(e.target.value)}
                  placeholder="Preferred domain or voucher note..."
                  className="rounded-xl text-xs"
                />
              </div>

              <Button
                type="submit"
                disabled={submittingClaim || summary.availablePoints < settings.min_claim_points}
                className="w-full brand-gradient text-white border-0 rounded-xl h-11 font-bold text-xs gap-1.5 cursor-pointer"
              >
                {submittingClaim ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
                {summary.availablePoints < settings.min_claim_points
                  ? `Need ${settings.min_claim_points} pts to Claim`
                  : "Submit Reward Claim"}
              </Button>
            </form>

            {/* Vouchers & Claim History & Ledger */}
            <div className="lg:col-span-7 space-y-5 min-w-0">
              <div className="rounded-3xl border border-border/50 bg-white/85 dark:bg-slate-900/60 p-5 sm:p-6 shadow-xs space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-foreground">Your Reward Vouchers</h3>
                  <Badge variant="outline" className="text-[10px] font-bold">
                    {vouchers.filter((v: any) => v.status === "active").length} active
                  </Badge>
                </div>
                {vouchers.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-3">
                    Redeem points in the Rewards tab to mint unique <span className="font-mono font-bold">SKXREW</span> checkout vouchers.
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                    {vouchers.map((vc: any) => {
                      const statusCls =
                        vc.status === "active"
                          ? "bg-emerald-500/15 text-emerald-700"
                          : vc.status === "used"
                          ? "bg-blue-500/15 text-blue-700"
                          : "bg-red-500/15 text-red-700";
                      const valLabel =
                        vc.discount_type === "fixed_amount" || Number(vc.discount_amount || 0) > 0
                          ? `₹${Number(vc.discount_amount || 0)} OFF`
                          : `${Number(vc.discount_percent || 0)}% OFF`;
                      return (
                        <div key={vc.id} className="rounded-2xl border border-border/50 bg-background/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                          <div className="space-y-0.5 min-w-0">
                            <p className="font-bold text-foreground truncate">
                              {vc.reward_title || "Reward Voucher"} · <span className="text-emerald-600">{valLabel}</span>
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              Expires {vc.expires_at ? new Date(vc.expires_at).toLocaleDateString() : "Never"}
                              {vc.used_platform ? ` · Used on ${vc.used_platform}` : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={vc.status !== "active"}
                              onClick={() => copyText(vc.voucher_code, `vc-${vc.id}`, "Voucher code")}
                              className="h-7 px-2.5 rounded-lg font-mono text-[11px] font-bold gap-1"
                            >
                              {vc.voucher_code} <Copy className="size-3" />
                            </Button>
                            <Badge className={`text-[10px] border-0 capitalize ${statusCls}`}>
                              {vc.status}
                            </Badge>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-border/50 bg-white/85 dark:bg-slate-900/60 p-5 sm:p-6 shadow-xs space-y-3">
                <h3 className="text-sm font-extrabold text-foreground">Claim History &amp; Voucher Codes</h3>
                {rewardClaims.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4">No claims submitted yet.</p>
                ) : (
                  <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                    {rewardClaims.map((cl: any) => (
                      <div key={cl.id} className="rounded-2xl border border-border/50 bg-background/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div className="space-y-0.5 min-w-0">
                          <p className="font-bold text-foreground truncate">{cl.reward_title}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {cl.points_spent} pts · {new Date(cl.created_at).toLocaleDateString()}
                            {cl.admin_note ? ` · ${cl.admin_note}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {cl.generated_coupon_code && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => copyText(cl.generated_coupon_code, `cl-${cl.id}`, "Voucher code")}
                              className="h-7 px-2.5 rounded-lg font-mono text-[11px] font-bold gap-1"
                            >
                              {cl.generated_coupon_code} <Copy className="size-3" />
                            </Button>
                          )}
                          <Badge className={`text-[10px] border-0 capitalize ${
                            cl.status === "completed" || cl.status === "approved"
                              ? "bg-emerald-500/15 text-emerald-700"
                              : cl.status === "rejected"
                              ? "bg-red-500/15 text-red-700"
                              : "bg-amber-500/15 text-amber-700"
                          }`}>
                            {cl.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-border/50 bg-white/85 dark:bg-slate-900/60 p-5 sm:p-6 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-foreground">Points Transaction History</h3>
                  <div className="flex flex-wrap gap-1">
                    {[
                      { id: "all", label: "All" },
                      { id: "credit", label: "Credit" },
                      { id: "pending", label: "Pending" },
                      { id: "debit", label: "Debit" },
                      { id: "reversal", label: "Reversal" },
                      { id: "adjustment", label: "Adjustment" },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setTxFilter(f.id)}
                        className={`rounded-lg px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                          txFilter === f.id
                            ? "bg-[#f95c4b] text-white"
                            : "bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
                {filteredTransactions.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4">No matching points transactions.</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {filteredTransactions.map((tx: any) => {
                      const isMinus = ["debit", "reversal", "expiry"].includes(String(tx.tx_type).toLowerCase());
                      return (
                        <div key={tx.id} className="rounded-xl border border-border/40 bg-muted/20 px-3 py-2.5 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground truncate">{tx.description}</p>
                            <p className="text-[10px] text-muted-foreground">
                              {new Date(tx.created_at).toLocaleString()} · {String(tx.source_type).replace(/_/g, " ")} ·{" "}
                              <span className="uppercase font-bold">{tx.tx_type}</span>
                            </p>
                          </div>
                          <span className={`font-black shrink-0 ${isMinus ? "text-red-600" : tx.tx_type === "pending" ? "text-amber-600" : "text-emerald-600"}`}>
                            {isMinus ? "-" : "+"}
                            {tx.points} pts
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════ */}
      {/* TAB 4: SOCIAL PROMOTION & SYSTEM 2 CAMPAIGNS    */}
      {/* ═══════════════════════════════════════════════ */}
      {subTab === "social" && (
        <div className="space-y-6">
          {/* PART A: Social Post Rewards (50 + 50 = up to 100 pts) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-foreground">LinkedIn &amp; Instagram Post Rewards (Up to 100 Points)</h3>
                <p className="text-xs text-muted-foreground">
                  Create a post mentioning <strong>@Skyrovix</strong>, submit your URL or screenshot, and earn {settings.linkedin_post_reward_points}+{settings.instagram_post_reward_points} points after admin verification.
                </p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              {/* LinkedIn Submission Card */}
              <div className="rounded-3xl border border-blue-200/70 bg-white/90 dark:bg-slate-900/60 p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="size-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                      <Linkedin className="size-4" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-sm text-foreground">LinkedIn Promotion</h4>
                      <p className="text-[11px] text-muted-foreground">+{settings.linkedin_post_reward_points} pts upon admin approval</p>
                    </div>
                  </div>
                  {liPromo && (
                    <Badge className={`text-[10px] capitalize border-0 ${
                      liPromo.status === "approved"
                        ? "bg-emerald-500/15 text-emerald-700"
                        : liPromo.status === "rejected"
                        ? "bg-red-500/15 text-red-700"
                        : "bg-amber-500/15 text-amber-700"
                    }`}>
                      {liPromo.status}
                    </Badge>
                  )}
                </div>

                {liPromo?.status === "approved" ? (
                  <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-3.5 text-xs text-emerald-800 space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="size-4 text-emerald-600" /> Approved! +{liPromo.points_awarded} points credited
                    </p>
                    {liPromo.post_url && (
                      <a href={liPromo.post_url} target="_blank" rel="noopener noreferrer" className="text-blue-700 underline inline-flex items-center gap-1">
                        View Submitted Post <ExternalLink className="size-3" />
                      </a>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {liPromo?.status === "rejected" && (
                      <div className="rounded-xl bg-red-50 border border-red-200 p-2.5 text-xs text-red-700">
                        <strong>Previous submission rejected:</strong> {liPromo.rejection_reason}
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold">LinkedIn Post URL *</Label>
                      <Input
                        value={liPostUrl}
                        onChange={(e) => setLiPostUrl(e.target.value)}
                        placeholder="https://www.linkedin.com/posts/..."
                        className="rounded-xl h-10 text-xs"
                        disabled={liPromo?.status === "pending"}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold">Notes / Mention Details</Label>
                      <Input
                        value={liNotes}
                        onChange={(e) => setLiNotes(e.target.value)}
                        placeholder="Tagged @Skyrovix in internship announcement..."
                        className="rounded-xl h-10 text-xs"
                        disabled={liPromo?.status === "pending"}
                      />
                    </div>
                    <Button
                      type="button"
                      disabled={submittingLi || liPromo?.status === "pending"}
                      onClick={() => handleSubmitSocial("linkedin")}
                      className="w-full rounded-xl h-10 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold gap-1.5 cursor-pointer"
                    >
                      {submittingLi ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                      {liPromo?.status === "pending" ? "Pending Admin Review" : "Submit LinkedIn Post"}
                    </Button>
                  </div>
                )}
              </div>

              {/* Instagram Submission Card */}
              <div className="rounded-3xl border border-pink-200/70 bg-white/90 dark:bg-slate-900/60 p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="size-9 rounded-xl bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 text-white flex items-center justify-center">
                      <Instagram className="size-4" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-sm text-foreground">Instagram Post / Story</h4>
                      <p className="text-[11px] text-muted-foreground">+{settings.instagram_post_reward_points} pts upon admin approval</p>
                    </div>
                  </div>
                  {igPromo && (
                    <Badge className={`text-[10px] capitalize border-0 ${
                      igPromo.status === "approved"
                        ? "bg-emerald-500/15 text-emerald-700"
                        : igPromo.status === "rejected"
                        ? "bg-red-500/15 text-red-700"
                        : "bg-amber-500/15 text-amber-700"
                    }`}>
                      {igPromo.status}
                    </Badge>
                  )}
                </div>

                {igPromo?.status === "approved" ? (
                  <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-3.5 text-xs text-emerald-800 space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="size-4 text-emerald-600" /> Approved! +{igPromo.points_awarded} points credited
                    </p>
                    {igPromo.post_url && (
                      <a href={igPromo.post_url} target="_blank" rel="noopener noreferrer" className="text-pink-700 underline inline-flex items-center gap-1">
                        View Submission <ExternalLink className="size-3" />
                      </a>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {igPromo?.status === "rejected" && (
                      <div className="rounded-xl bg-red-50 border border-red-200 p-2.5 text-xs text-red-700">
                        <strong>Previous submission rejected:</strong> {igPromo.rejection_reason}
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold">Instagram Post / Reel URL (Optional if screenshot uploaded)</Label>
                      <Input
                        value={igPostUrl}
                        onChange={(e) => setIgPostUrl(e.target.value)}
                        placeholder="https://www.instagram.com/p/..."
                        className="rounded-xl h-10 text-xs"
                        disabled={igPromo?.status === "pending"}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold flex items-center gap-1.5">
                        <Upload className="size-3.5" /> Story / Post Screenshot (PNG, JPG, WEBP · max 5MB)
                      </Label>
                      <Input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => handleSelectIgScreenshot(e.target.files?.[0] || null)}
                        className="rounded-xl h-10 text-xs"
                        disabled={igPromo?.status === "pending"}
                      />
                      {igPreviewUrl && (
                        <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-muted/30 p-2">
                          <img src={igPreviewUrl} alt="Instagram screenshot preview" className="h-12 w-12 rounded-lg object-cover border" />
                          <div className="min-w-0 flex-1 text-[11px]">
                            <p className="font-bold text-foreground truncate">{igScreenshot?.name}</p>
                            <p className="text-muted-foreground">Ready for admin verification</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSelectIgScreenshot(null)}
                            className="text-[11px] font-bold text-red-600 hover:underline px-2"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                    <Button
                      type="button"
                      disabled={submittingIg || igPromo?.status === "pending"}
                      onClick={() => handleSubmitSocial("instagram")}
                      className="w-full rounded-xl h-10 bg-gradient-to-r from-pink-600 to-purple-600 hover:opacity-95 text-white text-xs font-bold gap-1.5 cursor-pointer"
                    >
                      {submittingIg ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                      {igPromo?.status === "pending" ? "Pending Admin Review" : "Submit Instagram Promotion"}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* PART B: SYSTEM 2 — Student Acquisition via LinkedIn & Instagram Tracking Links (50 & 100 Join Milestones) */}
          <div className="rounded-3xl border border-border/50 bg-white/90 dark:bg-slate-900/60 p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <Badge className="bg-purple-500/15 text-purple-700 border-0 text-[10px] font-bold uppercase mb-1">
                  System 2 · Social Acquisition Tracking
                </Badge>
                <h3 className="text-base font-extrabold text-foreground">
                  LinkedIn &amp; Instagram Student Acquisition Milestones (50 &amp; 100 Joins)
                </h3>
                <p className="text-xs text-muted-foreground">
                  Track every signup &amp; verified join from your social posts separately. Hit 50 and 100 verified joins to earn automatic milestone bonuses!
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-2xl font-black text-purple-700">{totalCampaignVerified}</span>
                <span className="text-xs font-bold text-muted-foreground block">Verified Joins</span>
              </div>
            </div>

            {/* Platform Tracking Links & Separate Stats */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-blue-200/70 bg-blue-50/40 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-blue-900 flex items-center gap-1.5">
                    <Linkedin className="size-4 text-blue-600" /> LinkedIn Campaign Link
                  </span>
                  <span className="text-xs font-bold text-blue-700">
                    {liCampaign?.verified_joins || 0} verified / {liCampaign?.registrations_count || 0} joined
                  </span>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-white border border-blue-200 px-2.5 py-1.5">
                  <span className="text-[11px] font-mono text-foreground truncate flex-1">{liCampaignUrl}</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => copyText(liCampaignUrl, "sys2-li", "LinkedIn tracking link")}
                    className="h-7 px-2 text-xs font-bold text-blue-700"
                  >
                    {copiedKey === "sys2-li" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  </Button>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                  <div className="rounded-lg bg-white p-1.5"><strong className="block text-foreground">{liCampaign?.clicks_count || 0}</strong>Clicks</div>
                  <div className="rounded-lg bg-white p-1.5"><strong className="block text-amber-600">{liCampaign?.pending_joins || 0}</strong>Pending</div>
                  <div className="rounded-lg bg-white p-1.5"><strong className="block text-emerald-600">{liCampaign?.verified_joins || 0}</strong>Verified</div>
                </div>
              </div>

              <div className="rounded-2xl border border-pink-200/70 bg-pink-50/40 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-pink-900 flex items-center gap-1.5">
                    <Instagram className="size-4 text-pink-600" /> Instagram Campaign Link
                  </span>
                  <span className="text-xs font-bold text-pink-700">
                    {igCampaign?.verified_joins || 0} verified / {igCampaign?.registrations_count || 0} joined
                  </span>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-white border border-pink-200 px-2.5 py-1.5">
                  <span className="text-[11px] font-mono text-foreground truncate flex-1">{igCampaignUrl}</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => copyText(igCampaignUrl, "sys2-ig", "Instagram tracking link")}
                    className="h-7 px-2 text-xs font-bold text-pink-700"
                  >
                    {copiedKey === "sys2-ig" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  </Button>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                  <div className="rounded-lg bg-white p-1.5"><strong className="block text-foreground">{igCampaign?.clicks_count || 0}</strong>Clicks</div>
                  <div className="rounded-lg bg-white p-1.5"><strong className="block text-amber-600">{igCampaign?.pending_joins || 0}</strong>Pending</div>
                  <div className="rounded-lg bg-white p-1.5"><strong className="block text-emerald-600">{igCampaign?.verified_joins || 0}</strong>Verified</div>
                </div>
              </div>
            </div>

            {/* 50 & 100 Joins Milestone Bars */}
            <div className="grid sm:grid-cols-2 gap-4 pt-1">
              <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>50 Verified Joins Milestone</span>
                  <span className="text-emerald-600">+{settings.acquisition_milestone_50_points} pts Bonus</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-emerald-500 transition-all" style={{ width: `${pct50}%` }} />
                </div>
                <p className="text-[11px] text-muted-foreground">{Math.min(50, totalCampaignVerified)} / 50 verified joins ({pct50}%)</p>
              </div>

              <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>100 Verified Joins Milestone</span>
                  <span className="text-purple-600">+{settings.acquisition_milestone_100_points} pts Grand Bonus</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-purple-600 transition-all" style={{ width: `${pct100}%` }} />
                </div>
                <p className="text-[11px] text-muted-foreground">{Math.min(100, totalCampaignVerified)} / 100 verified joins ({pct100}%)</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════ */}
      {/* TAB 5: REWARDS STORE & CONFIGURED TIERS         */}
      {/* ═══════════════════════════════════════════════ */}
      {subTab === "rewards" && (
        <div className="space-y-6">
          {/* Rewards Store */}
          <div className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                  <Store className="size-4 text-[#f95c4b]" /> Skyrovix Rewards Store
                </h3>
                <p className="text-xs text-muted-foreground">
                  Redeem your available points (<strong className="text-emerald-600">{summary.availablePoints} pts</strong>) to generate instant promo codes usable at checkout. Minimum <strong className="text-foreground">{settings.min_claim_points} available points</strong> required to claim.
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {rewards.map((rw: any) => {
                const cost = Number(rw.points_required);
                const minClaimPts = Math.max(1, Number(settings.min_claim_points || 1000));
                const meetsMinClaim = summary.availablePoints >= minClaimPts;
                const canAfford = meetsMinClaim && summary.availablePoints >= cost;
                const neededPts = Math.max(cost, minClaimPts) - summary.availablePoints;
                const outOfStock = rw.stock_count >= 0 && Number(rw.claimed_count) >= Number(rw.stock_count);
                const alreadyClaimed = rewardClaims.some(
                  (c: any) => c.reward_id === rw.id && ["pending", "approved", "completed"].includes(c.status)
                );
                return (
                  <div key={rw.id} className="rounded-3xl border border-border/50 bg-white/85 dark:bg-slate-900/60 p-5 shadow-xs flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="outline" className="text-[10px] font-bold uppercase">
                          {rw.image_badge || rw.category}
                        </Badge>
                        <span className="font-mono text-xs font-black text-amber-600 bg-amber-500/10 px-2.5 py-0.5 rounded-full">
                          {cost} pts
                        </span>
                      </div>
                      <h4 className="font-extrabold text-sm text-foreground">{rw.title}</h4>
                      <p className="text-xs text-muted-foreground leading-relaxed">{rw.description}</p>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-border/40">
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>Discount: <strong className="text-emerald-600">{rw.discount_pct}% OFF</strong></span>
                        <span>
                          {rw.stock_count < 0
                            ? "Unlimited stock"
                            : `${Math.max(0, Number(rw.stock_count) - Number(rw.claimed_count))} left`}
                        </span>
                      </div>
                      <Button
                        type="button"
                        disabled={!canAfford || outOfStock || alreadyClaimed || redeemingId === rw.id}
                        onClick={() => handleRedeemReward(rw.id)}
                        className={`w-full rounded-xl h-10 text-xs font-bold gap-1.5 cursor-pointer ${
                          alreadyClaimed
                            ? "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/20"
                            : "brand-gradient text-white border-0"
                        }`}
                      >
                        {redeemingId === rw.id ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : alreadyClaimed ? (
                          <>
                            <CheckCircle2 className="size-4" /> Redeemed
                          </>
                        ) : outOfStock ? (
                          "Out of Stock"
                        ) : !meetsMinClaim ? (
                          `Need ${minClaimPts - summary.availablePoints} more pts (Min ${minClaimPts})`
                        ) : !canAfford ? (
                          `Need ${neededPts} more pts`
                        ) : (
                          "Redeem Reward"
                        )}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Loyalty Discount Tiers (5% to 50%) */}
          <div className="rounded-3xl border border-border/50 bg-white/85 dark:bg-slate-900/60 p-5 sm:p-6 shadow-xs space-y-4">
            <div>
              <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                <Layers className="size-4 text-amber-500" /> Existing Student Loyalty Discount Tiers (Up to 50% OFF)
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Collect referral points and complete verified referrals to unlock special loyalty discounts usable right inside Skyrovix checkout.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {discountTiers.map((tier: any) => (
                <div
                  key={tier.id}
                  className={`rounded-2xl border p-4 space-y-2 ${
                    tier.isUnlocked
                      ? "border-emerald-300 bg-emerald-50/60"
                      : "border-border/50 bg-muted/20"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sm text-foreground">{tier.name}</span>
                    <Badge className={`text-[10px] border-0 ${tier.isUnlocked ? "bg-emerald-600 text-white" : "bg-muted text-muted-foreground"}`}>
                      {tier.discount_pct}% OFF
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Requires <strong>{tier.required_points} pts</strong> &amp; <strong>{tier.required_referrals} referrals</strong>
                  </p>
                  <p className="text-[11px] font-bold flex items-center gap-1">
                    {tier.isUnlocked ? (
                      <span className="text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="size-3.5" /> Unlocked &amp; Ready in Checkout
                      </span>
                    ) : (
                      <span className="text-muted-foreground flex items-center gap-1">
                        <Lock className="size-3.5" /> Locked
                      </span>
                    )}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════ */}
      {/* TAB 6: LIVE LEADERBOARD & ACHIEVEMENT BADGES    */}
      {/* ═══════════════════════════════════════════════ */}
      {subTab === "leaderboard" && (
        <div className="grid lg:grid-cols-12 gap-5">
          {/* Top 10 Table */}
          <div className="lg:col-span-7 rounded-3xl border border-border/50 bg-white/85 dark:bg-slate-900/60 p-5 sm:p-6 shadow-xs space-y-4 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                  <Trophy className="size-4 text-amber-500" /> Top 10 Champions
                </h3>
                <p className="text-xs text-muted-foreground">Your current rank: #{myRank}</p>
              </div>
              <div className="flex rounded-xl bg-muted/60 p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setLeaderboardMode("all_time")}
                  className={`rounded-lg px-3 py-1 cursor-pointer ${leaderboardMode === "all_time" ? "bg-white text-foreground shadow-2xs" : "text-muted-foreground"}`}
                >
                  All-Time
                </button>
                <button
                  type="button"
                  onClick={() => setLeaderboardMode("monthly")}
                  className={`rounded-lg px-3 py-1 cursor-pointer ${leaderboardMode === "monthly" ? "bg-white text-foreground shadow-2xs" : "text-muted-foreground"}`}
                >
                  This Month
                </button>
              </div>
            </div>

            {activeLeaderboard.length === 0 ? (
              <p className="text-xs text-muted-foreground py-8 text-center">No leaderboard rankings recorded yet. Start referring to claim Rank #1!</p>
            ) : (
              <div className="space-y-2">
                {activeLeaderboard.map((row: any, idx: number) => {
                  const pts = leaderboardMode === "all_time" ? row.total_points : row.monthly_points;
                  const refs = leaderboardMode === "all_time" ? row.successful_referrals : row.monthly_referrals;
                  const isMe = String(row.user_id) === String(userId);
                  return (
                    <div
                      key={row.user_id}
                      className={`rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs ${
                        isMe ? "border-[#f95c4b]/40 bg-[#f95c4b]/5" : "border-border/50 bg-background/60"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`size-7 rounded-lg flex items-center justify-center font-black shrink-0 ${
                          idx === 0
                            ? "bg-amber-400 text-amber-950"
                            : idx === 1
                            ? "bg-slate-300 text-slate-900"
                            : idx === 2
                            ? "bg-orange-300 text-orange-950"
                            : "bg-muted text-muted-foreground"
                        }`}>
                          {idx + 1}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-foreground truncate">
                            {row.display_name} {isMe && <span className="text-[#f95c4b]">(You)</span>}
                          </p>
                          <p className="text-[10px] text-muted-foreground">{refs} verified referrals</p>
                        </div>
                      </div>
                      <span className="font-black text-amber-600 shrink-0">{pts} pts</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Achievement Badges */}
          <div className="lg:col-span-5 rounded-3xl border border-border/50 bg-white/85 dark:bg-slate-900/60 p-5 sm:p-6 shadow-xs space-y-4 min-w-0">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                  <Medal className="size-4 text-purple-600" /> Achievement Badges
                </h3>
                <p className="text-xs text-muted-foreground">{badges.length} of {ALL_ACHIEVEMENT_BADGES.length} unlocked</p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  copyText(
                    `I'm Ranked #${myRank} on Skyrovix Earn & Learn with ${summary.totalReferralPoints} points and ${badges.length} badges! Join via ${referralUrl}`,
                    "share-ach",
                    "Achievement post"
                  )
                }
                className="rounded-xl text-xs font-bold gap-1"
              >
                <Share2 className="size-3.5" /> Share
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ALL_ACHIEVEMENT_BADGES.map((b) => {
                const Icon = b.icon;
                const live = achievementProgress.find(
                  (ap: any) => ap.title === b.id || ap.badge_key === b.id
                );
                const unlocked = live ? Boolean(live.earned) : badges.includes(b.id);
                const pct = live ? Math.min(100, Number(live.pct ?? (unlocked ? 100 : 0))) : unlocked ? 100 : 0;
                const progressLabel =
                  live && live.progress_target > 0
                    ? `${Math.min(live.progress_current, live.progress_target)}/${live.progress_target}`
                    : null;
                return (
                  <div
                    key={b.id}
                    className={`rounded-2xl border p-3 space-y-2 ${
                      unlocked
                        ? "border-amber-300 bg-amber-50/70"
                        : "border-border/50 bg-muted/20 opacity-85"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`size-8 rounded-xl flex items-center justify-center shrink-0 ${
                        unlocked ? "bg-amber-500 text-white" : "bg-muted text-muted-foreground"
                      }`}>
                        <Icon className="size-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-xs text-foreground truncate flex items-center gap-1">
                          {b.title}
                          {unlocked && <BadgeCheck className="size-3.5 text-emerald-600 shrink-0" />}
                        </p>
                        <p className="text-[10px] text-muted-foreground leading-snug">{live?.description || b.desc}</p>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground">
                        <span>{unlocked ? "Unlocked" : "In Progress"}</span>
                        <span>{progressLabel ? `${progressLabel} (${pct}%)` : `${pct}%`}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${unlocked ? "bg-emerald-500" : "brand-gradient"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
