import { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/lib/db-client";
import { toast } from "sonner";
import { DOMAINS, getDomain } from "@/lib/constants";
import type { CouponRow } from "@/lib/coupons";
import { useAuth } from "@/lib/auth";
import { VerificationOfferDialog } from "@/components/admin/VerificationOfferDialog";
import {
  Percent, Plus, Search, Edit, Trash2, CheckCircle2, XCircle, Clock, Copy, Users, Mail, X, ExternalLink, Gift, Send,
} from "lucide-react";

function Portal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || typeof document === "undefined") return null;
  return createPortal(children, document.body);
}

const defaultForm = {
  code: "", description: "", discount_type: "percentage" as "percentage" | "fixed" | "free",
  discount_value: 10, applies_to: "both" as "both" | "course" | "internship" | "certificate" | "application" | "premium_plan",
  single_use_per_user: true,
  max_uses: 0, min_amount: 0, max_discount_amount: "",
  expires_at: "", applicable_domains: [] as string[],
};

function toMysqlDatetimeLocal(val?: string | null): string | null {
  if (!val) return null;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 19).replace("T", " ");
}

export function PromotionsSection() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [viewStudentsCoupon, setViewStudentsCoupon] = useState<CouponRow | null>(null);
  const [offerDialogOpen, setOfferDialogOpen] = useState(false);
  const [targetOfferCoupon, setTargetOfferCoupon] = useState<string | null>(null);

  // Query verification queue pending apps
  const { data: queueData } = useQuery({
    queryKey: ["admin-verification-pending-promo"],
    queryFn: async () => {
      const [appsRes, subsRes, certsRes, paysRes] = await Promise.all([
        supabase.from("applications").select("*").order("created_at", { ascending: false }),
        supabase.from("submissions").select("application_id, status"),
        supabase.from("certificates").select("application_id"),
        supabase.from("payments").select("application_id, utr_number, amount, status"),
      ]);
      const certSet = new Set(certsRes.data?.map((c: any) => c.application_id) || []);
      const appSubs = new Map<string, any[]>();
      subsRes.data?.forEach((s: any) => {
        if (!appSubs.has(s.application_id)) appSubs.set(s.application_id, []);
        appSubs.get(s.application_id)!.push(s);
      });
      const payMap: Record<string, any> = {};
      paysRes.data?.forEach((p: any) => { payMap[p.application_id] = p; });

      const pending = (appsRes.data || []).filter((app: any) => {
        if (app.submission_status === "rejected") return false;
        if (certSet.has(app.id) && (app.submission_status === "approved" || app.status === "completed")) return false;
        const subs = appSubs.get(app.id) || [];
        const approvedCount = subs.filter((s: any) => s.status === "approved").length;
        const taskLimits: Record<number, number> = app.domain === "fullstack"
          ? { 1: 5, 2: 8, 3: 25, 6: 50 }
          : { 1: 5, 2: 8, 3: 10, 6: 12 };
        const requiredDomainTasks = (app.total_tasks && app.total_tasks > 0)
          ? app.total_tasks
          : (taskLimits[app.duration ?? 1] ?? 5);
        const requiredTotalTasks = requiredDomainTasks + 1;
        const isTasksDone = app.all_tasks_verified === true || (approvedCount >= requiredTotalTasks);
        return isTasksDone && !certSet.has(app.id);
      });

      return { pending, payMap };
    },
    refetchInterval: 30_000,
  });

  const { data: coupons, isLoading } = useQuery({
    queryKey: ["admin-coupons"],
    queryFn: async () => {
      const { data } = await supabase.from("coupons" as any).select("*").order("created_at" as any, { ascending: false });
      return (data ?? []) as unknown as CouponRow[];
    },
  });

  // Query applications with coupon codes
  const { data: appliedApps } = useQuery({
    queryKey: ["admin-coupon-applications"],
    queryFn: async () => {
      const { data } = await (supabase
        .from("applications") as any)
        .select("id, full_name, email, phone, domain, college, course, year, created_at, status, coupon_code, intern_id")
        .not("coupon_code", "is", null);
      return (data ?? []) as any[];
    },
    refetchInterval: 15_000,
  });

  // Query payments with coupon codes
  const { data: appliedPayments } = useQuery({
    queryKey: ["admin-coupon-payments"],
    queryFn: async () => {
      const { data } = await (supabase
        .from("payments" as any) as any)
        .select("id, amount, coupon_code, created_at, status, application_id")
        .not("coupon_code", "is", null);
      return (data ?? []) as any[];
    },
    refetchInterval: 15_000,
  });

  // Map coupon_code (UPPERCASE) -> array of applications using this coupon
  const couponAppMap = useMemo(() => {
    const map = new Map<string, any[]>();
    if (!appliedApps) return map;

    for (const app of appliedApps) {
      if (!app.coupon_code) continue;
      const code = app.coupon_code.trim().toUpperCase();
      const list = map.get(code) || [];
      // avoid duplicates by app id
      if (!list.some((existing) => existing.id === app.id)) {
        list.push(app);
      }
      map.set(code, list);
    }
    return map;
  }, [appliedApps]);

  const getUsageCount = (c: CouponRow) => {
    const code = c.code.trim().toUpperCase();
    const appCount = couponAppMap.get(code)?.length ?? 0;
    return Math.max(appCount, c.current_uses ?? 0);
  };

  const totalUses = useMemo(() => {
    if (!coupons) return 0;
    let count = 0;
    for (const c of coupons) {
      count += getUsageCount(c);
    }
    return count;
  }, [coupons, couponAppMap]);

  const filtered = useMemo(() => {
    if (!search) return coupons;
    const q = search.toLowerCase();
    return coupons?.filter((c) =>
      c.code.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
    );
  }, [coupons, search]);

  const openNew = () => {
    setEditId(null);
    setForm(defaultForm);
    setDialogOpen(true);
  };

  const openEdit = (c: CouponRow) => {
    setEditId(c.id);
    setForm({
      code: c.code,
      description: c.description || "",
      discount_type: (c.discount_type as any) ?? "percentage",
      discount_value: Number(c.discount_value || 0),
      applies_to: ((c.applies_to as any) || "both"),
      single_use_per_user: c.single_use_per_user !== false,
      max_uses: Number(c.max_uses || 0),
      min_amount: Number(c.min_amount ?? 0),
      max_discount_amount: c.max_discount_amount?.toString() ?? "",
      expires_at: c.expires_at ? new Date(c.expires_at).toISOString().slice(0, 16) : "",
      applicable_domains: Array.isArray(c.applicable_domains) ? c.applicable_domains : [],
    });
    setDialogOpen(true);
  };

  const toggleActive = async (c: CouponRow) => {
    const { error } = await (supabase.from("coupons" as any) as any).update({ is_active: c.is_active ? 0 : 1 }).eq("id", c.id);
    if (error) { toast.error(error.message); return; }
    toast.success(`Coupon ${c.is_active ? "deactivated" : "activated"}`);
    qc.invalidateQueries({ queryKey: ["admin-coupons"] });
    qc.invalidateQueries({ queryKey: ["admin-coupons-list"] });
  };

  const deleteCoupon = async (c: CouponRow) => {
    if (!confirm(`Delete coupon "${c.code}"? This cannot be undone.`)) return;
    const { error } = await (supabase.from("coupons" as any) as any).delete().eq("id", c.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Coupon deleted");
    qc.invalidateQueries({ queryKey: ["admin-coupons"] });
    qc.invalidateQueries({ queryKey: ["admin-coupons-list"] });
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success("Coupon code copied");
  };

  const saveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim()) { toast.error("Coupon code is required"); return; }
    setSaving(true);
    try {
      const payload: Record<string, any> = {
        code: form.code.trim().toUpperCase(),
        description: form.description.trim(),
        discount_type: form.discount_type,
        discount_value: form.discount_type === "free" ? 100 : Number(form.discount_value || 0),
        applies_to: form.applies_to || "both",
        single_use_per_user: form.single_use_per_user ? 1 : 0,
        max_uses: Number(form.max_uses || 0),
        min_amount: Number(form.min_amount || 0),
        max_discount_amount: form.max_discount_amount ? parseFloat(form.max_discount_amount) : null,
        expires_at: toMysqlDatetimeLocal(form.expires_at),
        applicable_domains: form.applicable_domains.length > 0 ? form.applicable_domains : null,
      };

      if (editId) {
        const { error } = await (supabase.from("coupons" as any) as any).update(payload).eq("id", editId);
        if (error) throw error;
        toast.success("Coupon updated across both platforms");
      } else {
        payload.is_active = 1;
        const { error } = await (supabase.from("coupons" as any) as any).insert(payload);
        if (error) throw error;
        toast.success("Coupon created for selected platform(s)");
      }
      setDialogOpen(false);
      qc.invalidateQueries({ queryKey: ["admin-coupons"] });
      qc.invalidateQueries({ queryKey: ["admin-coupons-list"] });
    } catch (err: any) {
      if (err?.code === "23505" || String(err?.message || "").includes("Duplicate")) {
        toast.error("A coupon with this code already exists");
      } else {
        toast.error(err?.message || "Failed to save coupon");
      }
    } finally {
      setSaving(false);
    }
  };

  const domainToggle = (slug: string) => {
    setForm((f) => ({
      ...f,
      applicable_domains: f.applicable_domains.includes(slug)
        ? f.applicable_domains.filter((d) => d !== slug)
        : [...f.applicable_domains, slug],
    }));
  };

  const remaining = (c: CouponRow) => {
    const uses = getUsageCount(c);
    return c.max_uses > 0 ? Math.max(0, c.max_uses - uses) : Infinity;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2"><Percent className="size-5" /> Promotions & Coupons</h2>
          <p className="text-sm text-muted-foreground mt-1">Create and manage promotional coupon codes for discounts.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setTargetOfferCoupon(null);
              setOfferDialogOpen(true);
            }}
            className="rounded-xl border-purple-300 text-purple-700 hover:bg-purple-50 dark:border-purple-800 dark:text-purple-300 gap-1.5 h-10 font-bold"
          >
            <Gift className="size-4 text-purple-600 dark:text-purple-400" /> Offer to Verification Queue ({queueData?.pending?.length || 0})
          </Button>

          <Button onClick={openNew} className="brand-gradient text-white border-0 rounded-xl gap-1.5 h-10 font-semibold shadow-md">
            <Plus className="size-4" /> New Coupon
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="border-border/50 bg-white/60 dark:bg-white/5">
          <CardContent className="p-4 text-center"><p className="text-2xl font-bold">{coupons?.length ?? 0}</p><p className="text-xs text-muted-foreground mt-1">Total Coupons</p></CardContent>
        </Card>
        <Card className="border-border/50 bg-white/60 dark:bg-white/5">
          <CardContent className="p-4 text-center"><p className="text-2xl font-bold text-green-600">{coupons?.filter((c) => c.is_active).length ?? 0}</p><p className="text-xs text-muted-foreground mt-1">Active</p></CardContent>
        </Card>
        <Card className="border-border/50 bg-white/60 dark:bg-white/5">
          <CardContent className="p-4 text-center"><p className="text-2xl font-bold text-amber-600">{coupons?.filter((c) => !c.is_active).length ?? 0}</p><p className="text-xs text-muted-foreground mt-1">Inactive</p></CardContent>
        </Card>
        <Card className="border-border/50 bg-white/60 dark:bg-white/5">
          <CardContent className="p-4 text-center"><p className="text-2xl font-bold text-blue-600">{totalUses}</p><p className="text-xs text-muted-foreground mt-1">Total Uses</p></CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          placeholder="Search coupons..." value={search} onChange={(e) => setSearch(e.target.value)}
          className="pl-9 h-10 rounded-xl bg-white/60 dark:bg-white/5 border-border/50"
        />
      </div>

      {/* Coupon List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-20 rounded-2xl bg-white/60 animate-pulse dark:bg-white/5" />)}
        </div>
      ) : filtered?.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Percent className="size-10 mx-auto mb-3 opacity-40" />
          <p>{search ? "No coupons match your search" : "No coupons yet. Create your first one!"}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered?.map((c) => {
            const usesCount = getUsageCount(c);
            const usesLeft = remaining(c);
            const isExpired = c.expires_at && new Date(c.expires_at) < new Date();
            const appliedStudents = couponAppMap.get(c.code.trim().toUpperCase()) ?? [];

            return (
              <div key={c.id} className="rounded-2xl border border-border/50 bg-white/60 dark:bg-white/5 p-4 transition hover:shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <code className="rounded-lg bg-[#07284a]/10 dark:bg-white/10 px-2.5 py-1 font-mono text-sm font-bold tracking-wider">{c.code}</code>
                      <Badge className={`text-[10px] ${c.is_active ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300" : "bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-300"}`}>
                        {c.is_active ? "Active" : "Inactive"}
                      </Badge>
                      {isExpired && <Badge className="text-[10px] bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">Expired</Badge>}
                      <Badge className="text-[10px] bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300">
                        {c.discount_type === "free" || (c.discount_type === "percentage" && Number(c.discount_value) >= 100)
                          ? "100% FREE"
                          : c.discount_type === "percentage"
                          ? `${c.discount_value}% OFF`
                          : `₹${c.discount_value} OFF`}
                      </Badge>
                      <Badge variant="outline" className="text-[10px] uppercase tracking-wider">
                        {(c.applies_to || "both") === "both"
                          ? "Internship + Course"
                          : c.applies_to === "course"
                          ? "Course Only"
                          : c.applies_to || "both"}
                      </Badge>
                    </div>
                    {c.description && <p className="text-xs text-muted-foreground mt-2">{c.description}</p>}
                    <div className="flex items-center gap-4 mt-2 text-[11px] text-muted-foreground flex-wrap">
                      {c.applicable_domains && c.applicable_domains.length > 0
                        ? <span>Domains: {c.applicable_domains.length}</span>
                        : <span>All domains</span>}
                      
                      <button
                        type="button"
                        onClick={() => setViewStudentsCoupon(c)}
                        className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400 cursor-pointer"
                        title="Click to view students who applied this coupon"
                      >
                        <Users className="size-3.5" /> Used {usesCount}x ({appliedStudents.length} student{appliedStudents.length === 1 ? "" : "s"})
                      </button>

                      {c.max_uses > 0 && <span>{usesLeft} remaining (limit {c.max_uses})</span>}
                      {c.expires_at && <span className="flex items-center gap-1"><Clock className="size-3" /> Expires {new Date(c.expires_at).toLocaleDateString("en-IN")}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 px-2 rounded-lg border-purple-200 text-purple-700 hover:bg-purple-50 dark:border-purple-800 dark:text-purple-300 text-xs gap-1 font-medium"
                      onClick={() => {
                        setTargetOfferCoupon(c.code);
                        setOfferDialogOpen(true);
                      }}
                      title="Send Offer with this coupon to Verification Queue"
                    >
                      <Gift className="size-3 text-purple-600 dark:text-purple-400" /> Offer to Queue
                    </Button>
                    <Button size="icon" variant="ghost" className="size-8 rounded-lg" onClick={() => copyCode(c.code)} title="Copy code"><Copy className="size-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="size-8 rounded-lg text-blue-600 dark:text-blue-400" onClick={() => setViewStudentsCoupon(c)} title="View Students"><Users className="size-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="size-8 rounded-lg" onClick={() => openEdit(c)} title="Edit"><Edit className="size-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="size-8 rounded-lg" onClick={() => toggleActive(c)} title={c.is_active ? "Deactivate" : "Activate"}>
                      {c.is_active ? <XCircle className="size-3.5 text-amber-500" /> : <CheckCircle2 className="size-3.5 text-green-500" />}
                    </Button>
                    <Button size="icon" variant="ghost" className="size-8 rounded-lg hover:text-red-500" onClick={() => deleteCoupon(c)} title="Delete"><Trash2 className="size-3.5" /></Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Applied Students Modal */}
      {viewStudentsCoupon && (
        <AppliedStudentsModal
          coupon={viewStudentsCoupon}
          students={couponAppMap.get(viewStudentsCoupon.code.trim().toUpperCase()) ?? []}
          onClose={() => setViewStudentsCoupon(null)}
        />
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editId ? "Edit Coupon" : "Create Coupon"}</DialogTitle>
            <DialogDescription>
              {editId ? "Modify the coupon details below." : "Set up a new promotional coupon code."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveCoupon} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 sm:col-span-1">
                <Label>Coupon Code</Label>
                <Input
                  value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                  placeholder="e.g. DIWALI50" required className="mt-1 font-mono"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <Label>Discount Type</Label>
                <Select
                  value={form.discount_type}
                  onValueChange={(v) =>
                    setForm((f) => ({
                      ...f,
                      discount_type: v as "percentage" | "fixed" | "free",
                      discount_value: v === "free" ? 100 : f.discount_value,
                    }))
                  }
                >
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Percentage (%)</SelectItem>
                    <SelectItem value="fixed">Fixed Amount (₹)</SelectItem>
                    <SelectItem value="free">100% Free Waiver</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Discount Value</Label>
                <Input
                  type="number"
                  min={0}
                  disabled={form.discount_type === "free"}
                  value={form.discount_type === "free" ? 100 : form.discount_value}
                  onChange={(e) => setForm((f) => ({ ...f, discount_value: parseInt(e.target.value) || 0 }))}
                  required className="mt-1"
                />
              </div>
              <div>
                <Label>Applies To (Platform)</Label>
                <Select
                  value={form.applies_to}
                  onValueChange={(v) => setForm((f) => ({ ...f, applies_to: v as any }))}
                >
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="both">Both Platforms (Internship + Course)</SelectItem>
                    <SelectItem value="course">Skyrovix Course Only (skyrovix.online)</SelectItem>
                    <SelectItem value="internship">Internship Only (All Fees)</SelectItem>
                    <SelectItem value="certificate">Internship Certificate Fee</SelectItem>
                    <SelectItem value="application">Internship Application Fee</SelectItem>
                    <SelectItem value="premium_plan">Internship Premium Plan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Max Discount (₹, optional)</Label>
                <Input
                  type="number" min={0} value={form.max_discount_amount}
                  onChange={(e) => setForm((f) => ({ ...f, max_discount_amount: e.target.value }))}
                  placeholder="Leave empty for no cap" className="mt-1"
                />
              </div>
              <div>
                <Label>Max Uses (0 = unlimited)</Label>
                <Input
                  type="number" min={0} value={form.max_uses}
                  onChange={(e) => setForm((f) => ({ ...f, max_uses: parseInt(e.target.value) || 0 }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Min Amount (₹)</Label>
                <Input
                  type="number" min={0} value={form.min_amount}
                  onChange={(e) => setForm((f) => ({ ...f, min_amount: parseInt(e.target.value) || 0 }))}
                  className="mt-1"
                />
              </div>
              <div className="col-span-2">
                <Label>Expires At (optional)</Label>
                <Input
                  type="datetime-local" value={form.expires_at}
                  onChange={(e) => setForm((f) => ({ ...f, expires_at: e.target.value }))}
                  className="mt-1"
                />
              </div>
            </div>
            <div>
              <Label>Description (optional)</Label>
              <Textarea
                value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Internal note about this coupon..." className="mt-1 h-20"
              />
            </div>
            <div>
              <Label>Applicable Domains (leave empty for all)</Label>
              <div className="mt-1 flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                {DOMAINS.map((d) => {
                  const selected = form.applicable_domains.includes(d.slug);
                  return (
                    <button key={d.slug} type="button" onClick={() => domainToggle(d.slug)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium border transition ${
                        selected
                          ? "bg-[#07284a]/10 border-[#07284a]/30 text-[#07284a] dark:text-white dark:bg-white/10"
                          : "bg-transparent border-border/50 text-muted-foreground hover:border-border"
                      }`}
                    >
                      {d.name}
                    </button>
                  );
                })}
              </div>
            </div>
            <Button type="submit" className="w-full brand-gradient text-white border-0 rounded-xl h-11" disabled={saving}>
              {saving ? "Saving..." : editId ? "Update Coupon" : "Create Coupon"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Verification Queue Offer Dialog */}
      {offerDialogOpen && (
        <VerificationOfferDialog
          open={offerDialogOpen}
          onOpenChange={setOfferDialogOpen}
          adminId={user?.id || ""}
          pendingApps={queueData?.pending || []}
          paymentMap={queueData?.payMap || {}}
          initialCouponCode={targetOfferCoupon}
          onSuccess={() => {
            qc.invalidateQueries({ queryKey: ["admin-coupons"] });
            qc.invalidateQueries({ queryKey: ["admin-verification-pending"] });
          }}
        />
      )}
    </div>
  );
}

function AppliedStudentsModal({ coupon, students, onClose }: { coupon: CouponRow; students: any[]; onClose: () => void }) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!search) return students;
    const q = search.toLowerCase();
    return students.filter((s) =>
      s.full_name?.toLowerCase().includes(q) ||
      s.email?.toLowerCase().includes(q) ||
      s.college?.toLowerCase().includes(q) ||
      s.domain?.toLowerCase().includes(q) ||
      s.intern_id?.toLowerCase().includes(q)
    );
  }, [students, search]);

  return (
    <Portal>
      <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4" onClick={onClose}>
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
        <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-border/50 bg-white/95 p-6 shadow-2xl backdrop-blur-2xl dark:bg-[#1E293B]/95 my-auto" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between mb-4 border-b border-border/40 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <code className="rounded-lg bg-[#07284a]/10 dark:bg-white/10 px-2.5 py-1 font-mono text-sm font-bold tracking-wider">{coupon.code}</code>
                <Badge className="text-xs bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300">
                  {coupon.discount_type === "percentage" ? `${coupon.discount_value}% OFF` : `₹${coupon.discount_value} OFF`}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{students.length} student(s) applied with this coupon code</p>
            </div>
            <button onClick={onClose} className="grid size-8 place-items-center rounded-lg hover:bg-accent/50"><X className="size-4" /></button>
          </div>

          <div className="mb-4">
            <Input
              placeholder="Search applied students by name, email, college..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-full rounded-xl border-border/60 text-xs"
            />
          </div>

          <div className="overflow-x-auto rounded-xl border border-border/40">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/30 text-xs uppercase text-muted-foreground bg-muted/20">
                  <th className="px-3 py-2.5 text-left">Student</th>
                  <th className="px-3 py-2.5 text-left">Domain</th>
                  <th className="px-3 py-2.5 text-left">College</th>
                  <th className="px-3 py-2.5 text-left">Applied Date</th>
                  <th className="px-3 py-2.5 text-left">Status</th>
                  <th className="px-3 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-xs text-muted-foreground">No students found for this coupon.</td></tr>
                ) : (
                  filtered.map((s: any) => (
                    <tr key={s.id} className="border-b border-border/20 hover:bg-accent/20 transition">
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <div className="grid size-7 place-items-center rounded-full brand-gradient text-[10px] font-bold text-white">
                            {s.full_name ? String(s.full_name).charAt(0).toUpperCase() : "S"}
                          </div>
                          <div>
                            <p className="font-medium text-xs leading-snug">{s.full_name}</p>
                            <p className="text-[11px] text-muted-foreground leading-none">{s.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-xs"><Badge variant="secondary" className="text-[10px]">{getDomain(s.domain)?.name ?? s.domain}</Badge></td>
                      <td className="px-3 py-2.5 text-xs text-muted-foreground max-w-[150px] truncate">{s.college ?? "—"}</td>
                      <td className="px-3 py-2.5 text-xs text-muted-foreground whitespace-nowrap">{new Date(s.created_at).toLocaleDateString("en-IN")}</td>
                      <td className="px-3 py-2.5">
                        <Badge className={`text-[10px] ${
                          s.status === "completed" ? "bg-emerald-100 text-emerald-700" :
                          s.status === "ongoing" ? "bg-blue-100 text-blue-700" :
                          s.status === "approved" ? "bg-green-100 text-green-700" :
                          "bg-amber-100 text-amber-700"
                        }`}>{s.status}</Badge>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <a href={`mailto:${s.email}`} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition">
                          <Mail className="size-3" /> Email
                        </a>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Portal>
  );
}
