import React, { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  Coins,
  Download,
  ExternalLink,
  Eye,
  Flag,
  Gift,
  History,
  Instagram,
  Layers,
  Linkedin,
  Loader2,
  Percent,
  Plus,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  Store,
  Ticket,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  adminAdjustStudentPointsFn,
  adminDeleteDiscountCampaignFn,
  adminDeleteRewardFn,
  adminReverseTransactionFn,
  adminReviewReferralFn,
  adminReviewRewardClaimFn,
  adminReviewSocialPromotionFn,
  adminRevokeVoucherFn,
  adminSaveEarnLearnSettingsFn,
  adminUpsertBadgeThresholdFn,
  adminUpsertDiscountCampaignFn,
  adminUpsertRewardFn,
  getAdminEarnLearnOverviewFn,
} from "@/lib/earn-learn";

type AdminEarnTab =
  | "analytics"
  | "referrals"
  | "points"
  | "social"
  | "vouchers"
  | "discounts"
  | "rewards"
  | "reports";

export function EarnLearnAdminSection({ adminId }: { adminId: string }) {
  const qc = useQueryClient();
  const [subTab, setSubTab] = useState<AdminEarnTab>("analytics");
  const [refSearch, setRefSearch] = useState("");
  const [refFilter, setRefFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Manual Point Adjustment State
  const [adjUserId, setAdjUserId] = useState("");
  const [adjMode, setAdjMode] = useState<"credit" | "deduct">("credit");
  const [adjPoints, setAdjPoints] = useState("50");
  const [adjReason, setAdjReason] = useState("");
  const [adjusting, setAdjusting] = useState(false);

  // Rejection Reason Map
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [previewScreenshotUrl, setPreviewScreenshotUrl] = useState<string | null>(null);
  const [voucherFilter, setVoucherFilter] = useState<string>("all");
  const [reportKind, setReportKind] = useState<"referrals" | "platforms" | "campaigns" | "transactions" | "vouchers" | "fraud" | "leaderboard">("referrals");

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<Record<string, any> | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  // New Reward Form State
  const [newReward, setNewReward] = useState({
    title: "",
    category: "coupon",
    description: "",
    pointsRequired: 100,
    discountPct: 30,
    stockCount: 100,
    imageBadge: "Reward",
    isActive: true,
  });
  const [savingReward, setSavingReward] = useState(false);

  // New Discount Tier Form State
  const [newTier, setNewTier] = useState({
    name: "",
    tierLevel: "Diamond",
    discountPct: 25,
    requiredPoints: 150,
    requiredReferrals: 3,
    appliesTo: "all",
    maxRedemptionsPerUser: 1,
    expiresAt: "",
    isActive: true,
  });
  const [savingTier, setSavingTier] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin-earn-learn", adminId],
    enabled: !!adminId,
    queryFn: async () => {
      const res = await getAdminEarnLearnOverviewFn({ data: { adminId } });
      if (!settingsForm && res?.settings) {
        setSettingsForm(res.settings);
      }
      return res;
    },
    staleTime: 10000,
  });

  const refreshAll = () => qc.invalidateQueries({ queryKey: ["admin-earn-learn", adminId] });

  const handleReferralAction = async (
    referralId: string,
    action: "approve_credit" | "reject" | "flag_suspicious" | "unflag"
  ) => {
    setBusyId(referralId);
    try {
      const res = await adminReviewReferralFn({
        data: {
          adminId,
          referralId,
          action,
          reason: rejectReasons[referralId] || undefined,
        },
      });
      toast.success(res.message || "Updated referral");
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Failed to update referral");
    } finally {
      setBusyId(null);
    }
  };

  const handleSocialAction = async (promotionId: string, action: "approve" | "reject") => {
    setBusyId(promotionId);
    try {
      const res = await adminReviewSocialPromotionFn({
        data: {
          adminId,
          promotionId,
          action,
          rejectionReason: action === "reject" ? rejectReasons[promotionId] : undefined,
        },
      });
      toast.success(res.message || "Social promotion reviewed");
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Failed to review social submission");
    } finally {
      setBusyId(null);
    }
  };

  const handleClaimAction = async (claimId: string, status: "approved" | "rejected" | "completed") => {
    setBusyId(claimId);
    try {
      await adminReviewRewardClaimFn({
        data: {
          adminId,
          claimId,
          status,
          adminNote: rejectReasons[claimId] || undefined,
        },
      });
      toast.success(`Claim marked as ${status}`);
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Failed to update claim");
    } finally {
      setBusyId(null);
    }
  };

  const handleAdjustPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjUserId) return toast.error("Select a student first");
    const pts = Math.floor(Number(adjPoints) || 0);
    if (pts <= 0) return toast.error("Enter positive points amount");
    if (!adjReason.trim()) return toast.error("Audit reason is required for manual point adjustments");
    setAdjusting(true);
    try {
      await adminAdjustStudentPointsFn({
        data: {
          adminId,
          userId: adjUserId,
          mode: adjMode,
          points: pts,
          reason: adjReason.trim(),
        },
      });
      toast.success(`Successfully ${adjMode === "credit" ? "credited" : "deducted"} ${pts} points!`);
      setAdjReason("");
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Failed to adjust points");
    } finally {
      setAdjusting(false);
    }
  };

  const handleReverseTransaction = async (txId: string) => {
    const reason = (rejectReasons[`tx_${txId}`] || "").trim();
    if (!reason) {
      return toast.error("Please enter an audit reason before reversing this transaction");
    }
    setBusyId(txId);
    try {
      const res: any = await adminReverseTransactionFn({
        data: { adminId, txId, reason },
      });
      toast.success(res?.message || "Transaction reversed cleanly");
      setRejectReasons((p) => ({ ...p, [`tx_${txId}`]: "" }));
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Failed to reverse transaction");
    } finally {
      setBusyId(null);
    }
  };

  const handleRevokeVoucher = async (voucherId: string) => {
    const reason = (rejectReasons[`vc_${voucherId}`] || "").trim() || "Revoked by admin";
    setBusyId(voucherId);
    try {
      const res: any = await adminRevokeVoucherFn({
        data: { adminId, voucherId, reason },
      });
      toast.success(res?.message || "Voucher revoked");
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Failed to revoke voucher");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleBadgeThreshold = async (b: any, nextThreshold: number, nextActive: boolean) => {
    setBusyId(`badge_${b.badge_key}`);
    try {
      await adminUpsertBadgeThresholdFn({
        data: {
          adminId,
          badgeKey: b.badge_key,
          thresholdValue: nextThreshold,
          isActive: nextActive,
        },
      });
      toast.success(`Updated "${b.title}" threshold`);
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Failed to update badge rule");
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    setSavingSettings(true);
    try {
      await adminSaveEarnLearnSettingsFn({ data: { adminId, settings: settingsForm } });
      toast.success("Earn & Learn settings updated!");
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save settings");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateReward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReward.title.trim()) return toast.error("Reward title required");
    setSavingReward(true);
    try {
      await adminUpsertRewardFn({
        data: {
          adminId,
          ...newReward,
        },
      });
      toast.success("Reward created!");
      setNewReward({
        title: "",
        category: "coupon",
        description: "",
        pointsRequired: 100,
        discountPct: 30,
        stockCount: 100,
        imageBadge: "Reward",
        isActive: true,
      });
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Failed to add reward");
    } finally {
      setSavingReward(false);
    }
  };

  const handleToggleReward = async (rw: any) => {
    setBusyId(rw.id);
    try {
      await adminUpsertRewardFn({
        data: {
          adminId,
          id: rw.id,
          title: rw.title,
          category: rw.category,
          description: rw.description,
          pointsRequired: Number(rw.points_required),
          discountPct: Number(rw.discount_pct),
          stockCount: Number(rw.stock_count),
          imageBadge: rw.image_badge || undefined,
          isActive: !rw.is_active,
        },
      });
      toast.success("Reward updated");
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Failed");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteReward = async (id: string) => {
    setBusyId(id);
    try {
      await adminDeleteRewardFn({ data: { adminId, id } });
      toast.success("Reward deleted");
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateTier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTier.name.trim()) return toast.error("Campaign / Tier name required");
    setSavingTier(true);
    try {
      await adminUpsertDiscountCampaignFn({
        data: {
          adminId,
          ...newTier,
          expiresAt: newTier.expiresAt || null,
        },
      });
      toast.success("Discount tier created!");
      setNewTier({
        name: "",
        tierLevel: "Custom",
        discountPct: 25,
        requiredPoints: 150,
        requiredReferrals: 3,
        appliesTo: "all",
        maxRedemptionsPerUser: 1,
        expiresAt: "",
        isActive: true,
      });
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Failed to create tier");
    } finally {
      setSavingTier(false);
    }
  };

  const handleToggleTier = async (tier: any) => {
    setBusyId(tier.id);
    try {
      await adminUpsertDiscountCampaignFn({
        data: {
          adminId,
          id: tier.id,
          name: tier.name,
          tierLevel: tier.tier_level,
          discountPct: Number(tier.discount_pct),
          requiredPoints: Number(tier.required_points),
          requiredReferrals: Number(tier.required_referrals),
          appliesTo: tier.applies_to,
          maxRedemptionsPerUser: Number(tier.max_redemptions_per_user),
          expiresAt: tier.expires_at || null,
          isActive: !tier.is_active,
        },
      });
      toast.success("Discount tier updated");
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Failed");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteTier = async (id: string) => {
    setBusyId(id);
    try {
      await adminDeleteDiscountCampaignFn({ data: { adminId, id } });
      toast.success("Discount tier deleted");
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Failed");
    } finally {
      setBusyId(null);
    }
  };

  const filteredReferrals = useMemo(() => {
    const list = data?.referrals || [];
    return list.filter((r: any) => {
      if (refFilter !== "all" && r.status !== refFilter) return false;
      if (refSearch.trim()) {
        const q = refSearch.trim().toLowerCase();
        const text = `${r.referrer_name || ""} ${r.referrer_email || ""} ${r.referred_name || ""} ${r.referred_email || ""} ${r.referral_code || ""}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [data?.referrals, refFilter, refSearch]);

  const funnelChartData = useMemo(() => {
    const list = data?.referrals || [];
    return [
      { stage: "Registered", count: list.filter((r: any) => r.progress_step >= 2).length },
      { stage: "Applied", count: list.filter((r: any) => r.progress_step >= 3).length },
      { stage: "Started", count: list.filter((r: any) => r.progress_step >= 6).length },
      { stage: "Completed", count: list.filter((r: any) => r.progress_step >= 7).length },
      { stage: "Credited", count: list.filter((r: any) => r.status === "points_credited").length },
    ];
  }, [data?.referrals]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 gap-3">
        <Loader2 className="size-7 animate-spin text-[#f95c4b]" />
        <span className="text-sm font-semibold text-muted-foreground">Loading Earn &amp; Learn Admin...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50/50 p-6 text-center space-y-3">
        <p className="text-sm font-bold text-red-700">{(error as any)?.message || "Failed to load Earn & Learn data."}</p>
        <Button size="sm" onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }

  const {
    analytics,
    wallets,
    transactions,
    socialPromotions,
    rewardClaims,
    vouchers = [],
    rewards,
    discountCampaigns,
    socialCampaigns,
    auditLogs = [],
    badgesCatalog = [],
  } = data;

  const activeSettings: Record<string, any> = settingsForm || data.settings;

  const exportCsv = (kind: typeof reportKind) => {
    const csvEscape = (v: unknown) => {
      const s = v === null || v === undefined ? "" : String(v);
      return `"${s.replace(/"/g, '""')}"`;
    };
    let rows: Record<string, any>[] = [];
    if (kind === "referrals") {
      rows = (data.referrals || []).map((r: any) => ({
        id: r.id,
        referrer: r.referrer_name || r.referrer_email || r.referrer_user_id,
        referred: r.referred_name || r.referred_email || r.referred_user_id,
        code: r.referral_code,
        platform: r.source_platform,
        campaign_slug: r.campaign_slug || "",
        status: r.status,
        step: r.progress_step,
        points_earned: r.points_earned,
        pending_points: r.pending_points,
        suspicious: r.is_suspicious ? "YES" : "NO",
        created_at: r.created_at,
      }));
    } else if (kind === "platforms") {
      const counts: Record<string, { platform: string; total: number; qualified: number; points: number }> = {};
      for (const r of data.referrals || []) {
        const key = String(r.source_platform || "direct");
        if (!counts[key]) counts[key] = { platform: key, total: 0, qualified: 0, points: 0 };
        counts[key].total += 1;
        if (r.status === "points_credited") counts[key].qualified += 1;
        counts[key].points += Number(r.points_earned || 0);
      }
      rows = Object.values(counts);
    } else if (kind === "campaigns") {
      rows = (socialCampaigns || []).map((c: any) => ({
        student: c.full_name || c.email || c.user_id,
        platform: c.platform,
        slug: c.tracking_slug,
        clicks: c.clicks_count,
        registrations: c.registrations_count,
        verified_joins: c.verified_joins,
        milestone_50: c.milestone_50_awarded ? "YES" : "NO",
        milestone_100: c.milestone_100_awarded ? "YES" : "NO",
      }));
    } else if (kind === "transactions") {
      rows = (transactions || []).map((t: any) => ({
        id: t.id,
        student: t.full_name || t.email || t.user_id,
        type: t.tx_type,
        points: t.points,
        source_type: t.source_type,
        platform: t.source_platform || "",
        description: t.description,
        created_at: t.created_at,
      }));
    } else if (kind === "vouchers") {
      rows = (vouchers || []).map((v: any) => ({
        code: v.voucher_code,
        student: v.full_name || v.email || v.user_id,
        title: v.reward_title || "",
        status: v.status,
        discount_percent: v.discount_percent,
        discount_amount: v.discount_amount,
        used_platform: v.used_platform || "",
        used_order_id: v.used_order_id || "",
        expires_at: v.expires_at || "",
        created_at: v.created_at,
      }));
    } else if (kind === "fraud") {
      rows = (data.referrals || [])
        .filter((r: any) => Boolean(r.is_suspicious) || ["flagged", "rejected", "duplicate_blocked"].includes(r.status))
        .map((r: any) => ({
          id: r.id,
          referrer: r.referrer_name || r.referrer_email,
          referred: r.referred_name || r.referred_email,
          status: r.status,
          reason: r.suspicious_reason || "",
          created_at: r.created_at,
        }));
    } else if (kind === "leaderboard") {
      rows = (wallets || [])
        .slice()
        .sort((a: any, b: any) => Number(b.total_earned || 0) - Number(a.total_earned || 0))
        .map((w: any, idx: number) => ({
          rank: idx + 1,
          student: w.full_name || w.email || w.user_id,
          total_earned: w.total_earned,
          available_points: w.available_points,
          redeemed_points: w.redeemed_points,
          standard_code: w.standard_code,
        }));
    }

    if (rows.length === 0) {
      toast.error("No rows available to export for this report");
      return;
    }
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(","),
      ...rows.map((row) => headers.map((h) => csvEscape(row[h])).join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `skyrovix-earn-learn-${kind}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${rows.length} rows to CSV`);
  };

  const tabs: Array<{ id: AdminEarnTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "referrals", label: `Referrals (${data.referrals.length})`, icon: Users },
    { id: "points", label: `Points & Claims (${rewardClaims.filter((c: any) => c.status === "pending").length})`, icon: Coins },
    { id: "social", label: `Social Posts (${socialPromotions.filter((p: any) => p.status === "pending").length})`, icon: ShareCheckIcon },
    { id: "vouchers", label: `Vouchers (${vouchers.filter((v: any) => v.status === "active").length})`, icon: Ticket },
    { id: "discounts", label: "Discounts & Rules", icon: Percent },
    { id: "rewards", label: "Rewards Store", icon: Store },
    { id: "reports", label: `Reports & Audit (${auditLogs.length})`, icon: History },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold font-display text-foreground flex items-center gap-2">
            <Gift className="size-6 text-[#f95c4b]" /> Earn &amp; Learn Management
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Verify referrals, approve LinkedIn/Instagram promotions, configure System 1 (50% VIP) &amp; System 2 (50/100 Joins) rewards, and audit wallets.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => refetch()} className="rounded-xl text-xs font-bold self-start">
          Refresh Data
        </Button>
      </div>

      {/* Sub-navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                active
                  ? "brand-gradient text-white border-transparent shadow-md"
                  : "bg-white/70 text-muted-foreground border-border/60 hover:text-foreground"
              }`}
            >
              <Icon className="size-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* ═══════════════════════════════════ */}
      {/* TAB 1: ANALYTICS                    */}
      {/* ═══════════════════════════════════ */}
      {subTab === "analytics" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {[
              { label: "Total Referrals", value: analytics.totalReferrals },
              { label: "Successful", value: analytics.successfulReferrals },
              { label: "Conversion", value: `${analytics.conversionRate}%` },
              { label: "Points Issued", value: analytics.totalPointsIssued },
              { label: "Points Redeemed", value: analytics.totalPointsRedeemed },
              { label: "Social Posts", value: `${analytics.approvedSocialPromotions}/${analytics.totalSocialPromotions}` },
              { label: "Discounts Given", value: `₹${analytics.totalDiscountsProvided}` },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-border/60 bg-white/80 p-3.5 shadow-2xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">{stat.label}</span>
                <p className="text-xl font-black text-foreground mt-1">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            <div className="rounded-3xl border border-border/60 bg-white/85 p-5 shadow-xs space-y-4">
              <h3 className="text-sm font-extrabold text-foreground flex items-center gap-2">
                <TrendingUp className="size-4 text-blue-600" /> Referral Funnel Overview
              </h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={funnelChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="stage" fontSize={11} />
                    <YAxis allowDecimals={false} fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#f95c4b" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-3xl border border-border/60 bg-white/85 p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-extrabold text-foreground flex items-center gap-2">
                <Linkedin className="size-4 text-blue-600" /> System 2 · Social Acquisition Campaigns
              </h3>
              <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                {socialCampaigns.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-8 text-center">No social acquisition campaigns active yet.</p>
                ) : (
                  socialCampaigns.map((c: any) => (
                    <div key={c.id} className="rounded-xl border border-border/50 bg-muted/20 p-3 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-foreground truncate">
                          {c.full_name || c.email || c.user_id} · <span className="uppercase">{c.platform}</span>
                        </p>
                        <p className="text-[10px] text-muted-foreground font-mono">
                          Clicks: {c.clicks_count} · Joined: {c.registrations_count} · Verified: {c.verified_joins}
                        </p>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        {Boolean(c.milestone_50_awarded) && <Badge className="bg-emerald-600 text-white text-[9px]">50+</Badge>}
                        {Boolean(c.milestone_100_awarded) && <Badge className="bg-purple-600 text-white text-[9px]">100+</Badge>}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════ */}
      {/* TAB 2: REFERRAL MANAGEMENT          */}
      {/* ═══════════════════════════════════ */}
      {subTab === "referrals" && (
        <div className="rounded-3xl border border-border/60 bg-white/85 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="size-4 text-muted-foreground absolute left-3 top-3" />
              <Input
                value={refSearch}
                onChange={(e) => setRefSearch(e.target.value)}
                placeholder="Search referrer, referred student, email, or referral code..."
                className="pl-9 rounded-xl h-10 text-xs"
              />
            </div>
            <select
              value={refFilter}
              onChange={(e) => setRefFilter(e.target.value)}
              className="rounded-xl border border-border bg-white px-3 h-10 text-xs font-semibold"
            >
              <option value="all">All Statuses</option>
              <option value="link_clicked">Link Clicked</option>
              <option value="registered">Registered</option>
              <option value="internship_applied">Internship Applied</option>
              <option value="under_review">Under Review</option>
              <option value="approved">Approved</option>
              <option value="started">Started</option>
              <option value="completed">Completed</option>
              <option value="points_credited">Points Credited</option>
              <option value="flagged">Flagged / Suspicious</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="space-y-3">
            {filteredReferrals.length === 0 ? (
              <p className="text-xs text-muted-foreground py-8 text-center">No matching referrals found.</p>
            ) : (
              filteredReferrals.map((r: any) => (
                <div key={r.id} className="rounded-2xl border border-border/60 bg-background/70 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-foreground">
                        {r.referrer_name || r.referrer_email || r.referrer_user_id}
                      </span>
                      <span className="text-muted-foreground">→</span>
                      <span className="font-bold text-blue-700">{r.referred_name || r.referred_email || r.referred_user_id}</span>
                      <Badge variant="outline" className="font-mono text-[10px]">{r.referral_code}</Badge>
                      <Badge className={`text-[10px] border-0 capitalize ${
                        r.status === "points_credited"
                          ? "bg-emerald-500/15 text-emerald-700"
                          : r.is_suspicious || r.status === "flagged" || r.status === "rejected"
                          ? "bg-red-500/15 text-red-700"
                          : "bg-blue-500/15 text-blue-700"
                      }`}>
                        {String(r.status).replace(/_/g, " ")} (Step {r.progress_step}/8)
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Platform: <strong className="capitalize">{r.source_platform}</strong> · Program: {r.applied_program || "N/A"} · Earned:{" "}
                      <strong className="text-emerald-600">{r.points_earned}</strong> · Pending: <strong className="text-amber-600">{r.pending_points}</strong>
                      {r.suspicious_reason ? ` · Note: ${r.suspicious_reason}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Input
                      placeholder="Audit note / reason"
                      value={rejectReasons[r.id] || ""}
                      onChange={(e) => setRejectReasons((p) => ({ ...p, [r.id]: e.target.value }))}
                      className="h-8 w-40 rounded-lg text-[11px]"
                    />
                    {r.status !== "points_credited" && (
                      <Button
                        size="sm"
                        disabled={busyId === r.id}
                        onClick={() => handleReferralAction(r.id, "approve_credit")}
                        className="h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                      >
                        Approve &amp; Credit
                      </Button>
                    )}
                    {r.is_suspicious ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === r.id}
                        onClick={() => handleReferralAction(r.id, "unflag")}
                        className="h-8 rounded-lg text-[11px] font-bold"
                      >
                        Unflag
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === r.id}
                        onClick={() => handleReferralAction(r.id, "flag_suspicious")}
                        className="h-8 rounded-lg border-amber-300 text-amber-700 text-[11px] font-bold"
                      >
                        <Flag className="size-3 mr-1" /> Flag
                      </Button>
                    )}
                    {r.status !== "rejected" && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === r.id}
                        onClick={() => handleReferralAction(r.id, "reject")}
                        className="h-8 rounded-lg border-red-200 text-red-600 text-[11px] font-bold"
                      >
                        Reject
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════ */}
      {/* TAB 3: POINTS & CLAIMS MANAGEMENT   */}
      {/* ═══════════════════════════════════ */}
      {subTab === "points" && (
        <div className="space-y-5">
          {/* Manual Credit / Deduct Points */}
          <form onSubmit={handleAdjustPoints} className="rounded-3xl border border-border/60 bg-white/85 p-5 shadow-xs grid sm:grid-cols-5 gap-3 items-end">
            <div className="sm:col-span-2 space-y-1">
              <Label className="text-xs font-bold">Student Wallet</Label>
              <select
                value={adjUserId}
                onChange={(e) => setAdjUserId(e.target.value)}
                className="w-full rounded-xl border border-border bg-white px-3 h-10 text-xs font-semibold"
              >
                <option value="">Select student...</option>
                {wallets.map((w: any) => (
                  <option key={w.user_id} value={w.user_id}>
                    {w.full_name || w.email || w.user_id} ({w.available_points} avail)
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold">Action</Label>
              <select
                value={adjMode}
                onChange={(e) => setAdjMode(e.target.value as any)}
                className="w-full rounded-xl border border-border bg-white px-3 h-10 text-xs font-semibold"
              >
                <option value="credit">Credit (+)</option>
                <option value="deduct">Deduct (-)</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold">Points</Label>
              <Input type="number" min={1} value={adjPoints} onChange={(e) => setAdjPoints(e.target.value)} className="rounded-xl h-10 text-xs" />
            </div>
            <div className="space-y-1 flex gap-2">
              <Input required placeholder="Mandatory audit reason *" value={adjReason} onChange={(e) => setAdjReason(e.target.value)} className="rounded-xl h-10 text-xs" />
              <Button type="submit" disabled={adjusting} className="brand-gradient text-white rounded-xl h-10 px-4 text-xs font-bold shrink-0">
                {adjusting ? <Loader2 className="size-4 animate-spin" /> : "Apply"}
              </Button>
            </div>
          </form>

          {/* Reward Claims Approval Queue */}
          <div className="rounded-3xl border border-border/60 bg-white/85 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-extrabold text-foreground">Reward Claims Queue</h3>
            {rewardClaims.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4">No claims submitted.</p>
            ) : (
              <div className="space-y-2.5">
                {rewardClaims.map((cl: any) => (
                  <div key={cl.id} className="rounded-2xl border border-border/50 bg-background/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-bold text-foreground">
                        {cl.full_name || cl.email || cl.user_id} — {cl.reward_title}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {cl.points_spent} pts · {cl.claim_type} · Code: {cl.generated_coupon_code || "Pending"}
                        {cl.student_note ? ` · Note: ${cl.student_note}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="text-[10px] capitalize">{cl.status}</Badge>
                      {cl.status === "pending" && (
                        <>
                          <Button
                            size="sm"
                            disabled={busyId === cl.id}
                            onClick={() => handleClaimAction(cl.id, "approved")}
                            className="h-7 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                          >
                            Approve &amp; Issue Code
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyId === cl.id}
                            onClick={() => handleClaimAction(cl.id, "rejected")}
                            className="h-7 rounded-lg border-red-200 text-red-600 text-[11px] font-bold"
                          >
                            Reject &amp; Refund
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Student Wallets Overview */}
          <div className="rounded-3xl border border-border/60 bg-white/85 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-extrabold text-foreground">Student Wallets &amp; Referral Codes</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-border/60 text-[11px] text-muted-foreground uppercase">
                    <th className="py-2 pr-3">Student</th>
                    <th className="py-2 px-3">Std Code</th>
                    <th className="py-2 px-3">VIP 50% Code</th>
                    <th className="py-2 px-3">Earned</th>
                    <th className="py-2 px-3">Available</th>
                    <th className="py-2 px-3">Pending</th>
                    <th className="py-2 px-3">Redeemed</th>
                  </tr>
                </thead>
                <tbody>
                  {wallets.map((w: any) => (
                    <tr key={w.user_id} className="border-b border-border/40">
                      <td className="py-2.5 pr-3 font-semibold">{w.full_name || w.email || w.user_id}</td>
                      <td className="py-2.5 px-3 font-mono">{w.standard_code}</td>
                      <td className="py-2.5 px-3 font-mono text-amber-700 font-bold">{w.high_point_code || "Locked"}</td>
                      <td className="py-2.5 px-3 font-bold">{w.total_earned}</td>
                      <td className="py-2.5 px-3 font-bold text-emerald-600">{w.available_points}</td>
                      <td className="py-2.5 px-3 text-amber-600">{w.pending_points}</td>
                      <td className="py-2.5 px-3 text-blue-600">{w.redeemed_points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Transactions */}
          <div className="rounded-3xl border border-border/60 bg-white/85 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-extrabold text-foreground">Latest Point Transactions (Reversible Ledger)</h3>
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {transactions.map((t: any) => {
                const canReverse = ["credit", "adjustment"].includes(String(t.tx_type || "").toLowerCase()) && !t.reversed_by_tx_id;
                return (
                  <div key={t.id} className="rounded-xl border border-border/40 px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-semibold">
                        <strong>{t.full_name || t.email || t.user_id}</strong> — {t.description}
                      </span>
                      <div className="text-[10px] text-muted-foreground">
                        {new Date(t.created_at).toLocaleString()} · <span className="uppercase font-bold">{t.tx_type}</span>
                        {t.reversed_by_tx_id ? " · REVERSED" : ""}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`font-black ${["debit", "reversal"].includes(String(t.tx_type).toLowerCase()) ? "text-red-600" : "text-emerald-600"}`}>
                        {["debit", "reversal"].includes(String(t.tx_type).toLowerCase()) ? "-" : "+"}{t.points}
                      </span>
                      {canReverse && (
                        <>
                          <Input
                            placeholder="Reversal reason"
                            value={rejectReasons[`tx_${t.id}`] || ""}
                            onChange={(e) => setRejectReasons((p) => ({ ...p, [`tx_${t.id}`]: e.target.value }))}
                            className="h-7 w-32 rounded-lg text-[10px]"
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyId === t.id}
                            onClick={() => handleReverseTransaction(t.id)}
                            className="h-7 rounded-lg border-amber-300 text-amber-700 text-[10px] font-bold gap-1"
                          >
                            <RotateCcw className="size-3" /> Reverse
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════ */}
      {/* TAB 4: SOCIAL PROMOTIONS REVIEW     */}
      {/* ═══════════════════════════════════ */}
      {subTab === "social" && (
        <div className="rounded-3xl border border-border/60 bg-white/85 p-5 shadow-xs space-y-4">
          <h3 className="text-base font-extrabold text-foreground">LinkedIn &amp; Instagram Post Submissions</h3>
          {socialPromotions.length === 0 ? (
            <p className="text-xs text-muted-foreground py-8 text-center">No social post submissions yet.</p>
          ) : (
            <div className="space-y-3">
              {socialPromotions.map((sp: any) => (
                <div key={sp.id} className="rounded-2xl border border-border/60 bg-background/70 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge className={`text-[10px] uppercase border-0 ${
                        sp.platform === "linkedin" ? "bg-blue-600 text-white" : "bg-pink-600 text-white"
                      }`}>
                        {sp.platform}
                      </Badge>
                      <span className="font-extrabold text-foreground">{sp.full_name || sp.email || sp.user_id}</span>
                      <Badge variant="outline" className="text-[10px] capitalize">{sp.status}</Badge>
                    </div>
                    {sp.post_url && (
                      <a
                        href={sp.post_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-700 underline inline-flex items-center gap-1 break-all"
                      >
                        Open Submitted Post URL <ExternalLink className="size-3 shrink-0" />
                      </a>
                    )}
                    {sp.screenshot_url && (
                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setPreviewScreenshotUrl(encodeURI(decodeURI(sp.screenshot_url)))}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1 text-[11px] font-bold text-purple-700 hover:bg-purple-100 cursor-pointer"
                        >
                          <Eye className="size-3.5" /> Preview Screenshot
                        </button>
                        <a
                          href={encodeURI(decodeURI(sp.screenshot_url))}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-purple-700 underline inline-flex items-center gap-1 text-[11px]"
                        >
                          Open Tab <ExternalLink className="size-3" />
                        </a>
                      </div>
                    )}
                    {sp.rejection_reason && <p className="text-red-600 font-semibold">Reason: {sp.rejection_reason}</p>}
                  </div>

                  {sp.status === "pending" && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Input
                        placeholder="Rejection reason (if rejecting)"
                        value={rejectReasons[sp.id] || ""}
                        onChange={(e) => setRejectReasons((p) => ({ ...p, [sp.id]: e.target.value }))}
                        className="h-8 w-52 rounded-lg text-[11px]"
                      />
                      <Button
                        size="sm"
                        disabled={busyId === sp.id}
                        onClick={() => handleSocialAction(sp.id, "approve")}
                        className="h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                      >
                        Approve &amp; Award Points
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === sp.id}
                        onClick={() => handleSocialAction(sp.id, "reject")}
                        className="h-8 rounded-lg border-red-200 text-red-600 text-[11px] font-bold"
                      >
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════ */}
      {/* TAB 5: DISCOUNTS & SYSTEM 1/2 RULES */}
      {/* ═══════════════════════════════════ */}
      {subTab === "discounts" && (
        <div className="space-y-6">
          {/* Earn & Learn Core Settings */}
          <form onSubmit={handleSaveSettings} className="rounded-3xl border border-border/60 bg-white/85 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                <Settings className="size-4 text-[#f95c4b]" /> System 1, System 2 &amp; Referral Rule Configuration
              </h3>
              <Button type="submit" disabled={savingSettings} className="brand-gradient text-white rounded-xl h-9 px-4 text-xs font-bold">
                {savingSettings ? <Loader2 className="size-4 animate-spin" /> : "Save Configuration"}
              </Button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {[
                { key: "referral_points_reward", label: "Referral Base Points" },
                { key: "bonus_referral_points", label: "Bonus Referral Points" },
                { key: "new_student_discount_pct", label: "New Student Ref Discount %" },
                { key: "min_claim_points", label: "Min Claim Points" },
                { key: "high_point_threshold", label: "Sys 1 High-Point Threshold" },
                { key: "high_point_discount_pct", label: "Sys 1 VIP New Student Disc %" },
                { key: "high_point_offer_valid_days", label: "Sys 1 Validity Days" },
                { key: "high_point_max_redemptions", label: "Sys 1 Max Redemptions" },
                { key: "linkedin_post_reward_points", label: "LinkedIn Post Points" },
                { key: "instagram_post_reward_points", label: "Instagram Post Points" },
                { key: "acquisition_milestone_50_points", label: "Sys 2: 50 Joins Bonus Pts" },
                { key: "acquisition_milestone_100_points", label: "Sys 2: 100 Joins Bonus Pts" },
                { key: "attribution_window_days", label: "Attribution Window (Days)" },
                { key: "voucher_expiry_days", label: "Voucher Expiry (Days)" },
              ].map((fld) => (
                <div key={fld.key} className="space-y-1">
                  <Label className="text-[11px] font-bold">{fld.label}</Label>
                  <Input
                    type="number"
                    value={activeSettings?.[fld.key] ?? 0}
                    onChange={(e) => setSettingsForm({ ...activeSettings, [fld.key]: Number(e.target.value) })}
                    className="rounded-xl h-9 text-xs"
                  />
                </div>
              ))}
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-[11px] font-bold">Qualifying Action to Credit Referral Points</Label>
                <select
                  value={activeSettings?.qualifying_action || "internship_completed"}
                  onChange={(e) => setSettingsForm({ ...activeSettings, qualifying_action: e.target.value })}
                  className="w-full rounded-xl border border-border bg-white px-3 h-9 text-xs font-semibold"
                >
                  <option value="application_approved">Application Approved</option>
                  <option value="internship_started">Internship Started</option>
                  <option value="internship_completed">Internship Completed (Recommended)</option>
                  <option value="course_enrolled">Course Enrolled</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] font-bold">Leaderboard Policy</Label>
                <select
                  value={activeSettings?.leaderboard_policy || "monthly_and_all_time"}
                  onChange={(e) => setSettingsForm({ ...activeSettings, leaderboard_policy: e.target.value })}
                  className="w-full rounded-xl border border-border bg-white px-3 h-9 text-xs font-semibold"
                >
                  <option value="monthly_and_all_time">Monthly + All-Time</option>
                  <option value="all_time_only">All-Time Only</option>
                  <option value="monthly_only">Monthly Only</option>
                  <option value="disabled">Disabled</option>
                </select>
              </div>
              <div className="space-y-1 flex items-end pb-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(activeSettings?.leaderboard_enabled ?? true)}
                    onChange={(e) => setSettingsForm({ ...activeSettings, leaderboard_enabled: e.target.checked })}
                    className="size-4 accent-[#f95c4b]"
                  />
                  Enable Public Leaderboard
                </label>
              </div>
            </div>
          </form>

          {/* Achievement Badges Threshold Config */}
          {badgesCatalog.length > 0 && (
            <div className="rounded-3xl border border-border/60 bg-white/85 p-5 sm:p-6 shadow-xs space-y-4">
              <div>
                <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                  <Award className="size-4 text-purple-600" /> Achievement Badge Thresholds
                </h3>
                <p className="text-xs text-muted-foreground">Configure automatic badge unlock criteria for students across both sites.</p>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {badgesCatalog.map((b: any) => (
                  <div key={b.badge_key} className="rounded-2xl border border-border/50 bg-muted/20 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-foreground">{b.title}</span>
                      <Badge variant="outline" className="text-[10px]">{b.metric_type}</Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground">{b.description}</p>
                    <div className="flex items-center gap-2 pt-1">
                      <Input
                        type="number"
                        min={1}
                        defaultValue={b.threshold_value}
                        onBlur={(e) => {
                          const v = Number(e.target.value);
                          if (v > 0 && v !== Number(b.threshold_value)) {
                            void handleToggleBadgeThreshold(b, v, Boolean(b.is_active));
                          }
                        }}
                        className="h-8 w-24 rounded-lg text-xs"
                      />
                      <Button
                        size="sm"
                        variant={b.is_active ? "default" : "outline"}
                        disabled={busyId === `badge_${b.badge_key}`}
                        onClick={() => void handleToggleBadgeThreshold(b, Number(b.threshold_value), !Boolean(b.is_active))}
                        className="h-8 rounded-lg text-[11px] font-bold"
                      >
                        {b.is_active ? "Enabled" : "Disabled"}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Points-Based Loyalty Discount Tiers CRUD */}
          <div className="rounded-3xl border border-border/60 bg-white/85 p-5 sm:p-6 shadow-xs space-y-4">
            <h3 className="text-base font-extrabold text-foreground">Loyalty Discount Tiers (5% to 50%)</h3>

            <form onSubmit={handleCreateTier} className="grid sm:grid-cols-6 gap-2.5 items-end bg-muted/20 p-3.5 rounded-2xl border border-border/50">
              <div className="space-y-1">
                <Label className="text-[11px] font-bold">Name</Label>
                <Input value={newTier.name} onChange={(e) => setNewTier({ ...newTier, name: e.target.value })} placeholder="Gold Tier" className="h-9 rounded-xl text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] font-bold">Discount %</Label>
                <Input type="number" min={1} max={100} value={newTier.discountPct} onChange={(e) => setNewTier({ ...newTier, discountPct: Number(e.target.value) })} className="h-9 rounded-xl text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] font-bold">Req. Points</Label>
                <Input type="number" min={0} value={newTier.requiredPoints} onChange={(e) => setNewTier({ ...newTier, requiredPoints: Number(e.target.value) })} className="h-9 rounded-xl text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] font-bold">Req. Referrals</Label>
                <Input type="number" min={0} value={newTier.requiredReferrals} onChange={(e) => setNewTier({ ...newTier, requiredReferrals: Number(e.target.value) })} className="h-9 rounded-xl text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] font-bold">Expiry</Label>
                <Input type="date" value={newTier.expiresAt} onChange={(e) => setNewTier({ ...newTier, expiresAt: e.target.value })} className="h-9 rounded-xl text-xs" />
              </div>
              <Button type="submit" disabled={savingTier} className="brand-gradient text-white h-9 rounded-xl text-xs font-bold gap-1">
                {savingTier ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />} Add Tier
              </Button>
            </form>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {discountCampaigns.map((t: any) => (
                <div key={t.id} className="rounded-2xl border border-border/50 p-3.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-extrabold text-foreground">{t.name} ({t.discount_pct}% OFF)</p>
                    <p className="text-[11px] text-muted-foreground">
                      Min {t.required_points} pts · {t.required_referrals} refs · {t.is_active ? "Active" : "Disabled"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="outline" disabled={busyId === t.id} onClick={() => handleToggleTier(t)} className="h-7 px-2 text-[10px]">
                      {t.is_active ? "Disable" : "Enable"}
                    </Button>
                    <Button size="sm" variant="ghost" disabled={busyId === t.id} onClick={() => handleDeleteTier(t.id)} className="h-7 px-2 text-red-600">
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════ */}
      {/* TAB 6: REWARDS STORE CRUD           */}
      {/* ═══════════════════════════════════ */}
      {subTab === "rewards" && (
        <div className="rounded-3xl border border-border/60 bg-white/85 p-5 sm:p-6 shadow-xs space-y-5">
          <h3 className="text-base font-extrabold text-foreground">Rewards Store Catalog</h3>

          <form onSubmit={handleCreateReward} className="grid sm:grid-cols-6 gap-2.5 items-end bg-muted/20 p-3.5 rounded-2xl border border-border/50">
            <div className="sm:col-span-2 space-y-1">
              <Label className="text-[11px] font-bold">Reward Name</Label>
              <Input value={newReward.title} onChange={(e) => setNewReward({ ...newReward, title: e.target.value })} placeholder="Free Certificate Voucher" className="h-9 rounded-xl text-xs" />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-bold">Category</Label>
              <select value={newReward.category} onChange={(e) => setNewReward({ ...newReward, category: e.target.value })} className="w-full h-9 rounded-xl border border-border bg-white px-2 text-xs">
                <option value="internship">Free Internship</option>
                <option value="course">Free Course</option>
                <option value="coupon">Discount Coupon</option>
                <option value="learning_material">Learning Material</option>
                <option value="special">Special Offer</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-bold">Req. Points</Label>
              <Input type="number" min={10} value={newReward.pointsRequired} onChange={(e) => setNewReward({ ...newReward, pointsRequired: Number(e.target.value) })} className="h-9 rounded-xl text-xs" />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-bold">Discount %</Label>
              <Input type="number" min={1} max={100} value={newReward.discountPct} onChange={(e) => setNewReward({ ...newReward, discountPct: Number(e.target.value) })} className="h-9 rounded-xl text-xs" />
            </div>
            <Button type="submit" disabled={savingReward} className="brand-gradient text-white h-9 rounded-xl text-xs font-bold gap-1">
              {savingReward ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />} Add Reward
            </Button>
          </form>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {rewards.map((rw: any) => (
              <div key={rw.id} className="rounded-2xl border border-border/50 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-foreground">{rw.title}</span>
                  <Badge variant="outline" className="text-[10px]">{rw.points_required} pts</Badge>
                </div>
                <p className="text-[11px] text-muted-foreground">{rw.description}</p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] font-semibold">
                    {rw.discount_pct}% OFF · Claimed {rw.claimed_count}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="outline" disabled={busyId === rw.id} onClick={() => handleToggleReward(rw)} className="h-7 px-2 text-[10px]">
                      {rw.is_active ? "Active" : "Paused"}
                    </Button>
                    <Button size="sm" variant="ghost" disabled={busyId === rw.id} onClick={() => handleDeleteReward(rw.id)} className="h-7 px-2 text-red-600">
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════ */}
      {/* TAB 7: REWARD VOUCHERS MANAGEMENT   */}
      {/* ═══════════════════════════════════ */}
      {subTab === "vouchers" && (
        <div className="rounded-3xl border border-border/60 bg-white/85 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                <Ticket className="size-4 text-[#f95c4b]" /> Issued Reward Vouchers ({vouchers.length})
              </h3>
              <p className="text-xs text-muted-foreground">Monitor SKXREW vouchers redeemed across Course and Internship checkout or revoke fraudulent codes.</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {["all", "active", "used", "expired", "revoked"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setVoucherFilter(st)}
                  className={`rounded-lg px-3 py-1 text-[11px] font-bold capitalize cursor-pointer ${
                    voucherFilter === st ? "bg-[#f95c4b] text-white" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {vouchers.filter((v: any) => voucherFilter === "all" || v.status === voucherFilter).length === 0 ? (
              <p className="text-xs text-muted-foreground py-8 text-center">No matching vouchers found.</p>
            ) : (
              vouchers
                .filter((v: any) => voucherFilter === "all" || v.status === voucherFilter)
                .map((v: any) => (
                  <div key={v.id} className="rounded-2xl border border-border/60 bg-background/70 p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-black text-[#f95c4b]">{v.voucher_code}</span>
                        <Badge className={`text-[10px] border-0 capitalize ${
                          v.status === "active"
                            ? "bg-emerald-500/15 text-emerald-700"
                            : v.status === "used"
                            ? "bg-blue-500/15 text-blue-700"
                            : "bg-red-500/15 text-red-700"
                        }`}>
                          {v.status}
                        </Badge>
                        <span className="font-bold text-foreground">{v.reward_title || "Reward Voucher"}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Student: <strong>{v.full_name || v.email || v.user_id}</strong> · Value:{" "}
                        {v.discount_type === "fixed_amount" && Number(v.discount_amount || 0) > 0
                          ? `₹${v.discount_amount} OFF`
                          : `${v.discount_percent || 0}% OFF`}
                        {v.used_platform ? ` · Used on ${v.used_platform} (${v.used_order_id || ""})` : ""}
                        {v.expires_at ? ` · Expires ${new Date(v.expires_at).toLocaleDateString()}` : ""}
                      </p>
                    </div>
                    {v.status === "active" && (
                      <div className="flex items-center gap-2 shrink-0">
                        <Input
                          placeholder="Revoke reason"
                          value={rejectReasons[`vc_${v.id}`] || ""}
                          onChange={(e) => setRejectReasons((p) => ({ ...p, [`vc_${v.id}`]: e.target.value }))}
                          className="h-8 w-36 rounded-lg text-[11px]"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === v.id}
                          onClick={() => void handleRevokeVoucher(v.id)}
                          className="h-8 rounded-lg border-red-200 text-red-600 text-[11px] font-bold"
                        >
                          Revoke
                        </Button>
                      </div>
                    )}
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════ */}
      {/* TAB 8: REPORTS CSV & AUDIT LOGS     */}
      {/* ═══════════════════════════════════ */}
      {subTab === "reports" && (
        <div className="space-y-5">
          <div className="rounded-3xl border border-border/60 bg-white/85 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                  <Download className="size-4 text-[#f95c4b]" /> CSV Export &amp; Analytics Reports
                </h3>
                <p className="text-xs text-muted-foreground">Export clean structured reports across referrals, platforms, campaigns, ledger, vouchers, fraud alerts, and leaderboard.</p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => exportCsv(reportKind)}
                className="brand-gradient text-white rounded-xl h-9 px-4 text-xs font-bold gap-1.5"
              >
                <Download className="size-3.5" /> Export {reportKind.toUpperCase()} CSV
              </Button>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { id: "referrals", label: "Referrals" },
                { id: "platforms", label: "Platform Breakdown" },
                { id: "campaigns", label: "Social Campaigns" },
                { id: "transactions", label: "Points Ledger" },
                { id: "vouchers", label: "Vouchers" },
                { id: "fraud", label: "Flagged / Fraud Cases" },
                { id: "leaderboard", label: "Leaderboard Ranks" },
              ].map((rk) => (
                <button
                  key={rk.id}
                  type="button"
                  onClick={() => setReportKind(rk.id as any)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold border cursor-pointer ${
                    reportKind === rk.id
                      ? "bg-[#f95c4b] text-white border-transparent"
                      : "bg-white text-muted-foreground border-border/60"
                  }`}
                >
                  {rk.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-border/60 bg-white/85 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-extrabold text-foreground flex items-center gap-2">
              <History className="size-4 text-blue-600" /> Immutable Earn &amp; Learn Admin Audit Log ({auditLogs.length})
            </h3>
            {auditLogs.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">No admin audit events recorded yet.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {auditLogs.map((log: any) => (
                  <div key={log.id} className="rounded-xl border border-border/50 bg-background/70 px-3.5 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className="font-mono text-[10px]">{log.action}</Badge>
                        <span className="font-bold text-foreground">{log.target_type} · {log.target_id}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                        Actor: <strong>{log.admin_name || log.admin_email || log.admin_id}</strong>
                        {log.reason ? ` · Reason: ${log.reason}` : ""}
                      </p>
                    </div>
                    <span className="text-[10px] text-muted-foreground font-mono shrink-0">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Screenshot Preview Lightbox Modal */}
      {previewScreenshotUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewScreenshotUrl(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-sm text-foreground">Social Proof Screenshot Preview</h4>
              <Button size="sm" variant="outline" onClick={() => setPreviewScreenshotUrl(null)} className="rounded-xl text-xs">
                Close
              </Button>
            </div>
            <img
              src={previewScreenshotUrl}
              alt="Submitted social screenshot"
              className="w-full max-h-[70vh] object-contain rounded-2xl border bg-slate-50"
            />
          </div>
        </div>
      )}
    </div>
  );
}

function ShareCheckIcon({ className }: { className?: string }) {
  return <Award className={className} />;
}
