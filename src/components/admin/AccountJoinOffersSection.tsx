import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  getAccountOnlyStudentsAdminFn,
  updateAccountJoinOfferSettingsAdminFn,
  sendAccountJoinOffersAdminFn,
} from "@/lib/account-join-offers";
import { getAccountJoinOfferEmailHtml } from "@/lib/email-helpers";
import {
  Gift,
  Users,
  Send,
  CheckCircle2,
  Mail,
  Search,
  Sparkles,
  Loader2,
  Eye,
  Save,
  Clock,
  Award,
  RefreshCw,
} from "lucide-react";

export function AccountJoinOffersSection({ adminId }: { adminId: string }) {
  const qc = useQueryClient();
  const [filterMode, setFilterMode] = useState<"all" | "not_sent" | "sent_pending" | "converted">("all");
  const [search, setSearch] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Settings form state
  const [settingsInit, setSettingsInit] = useState(false);
  const [isEnabled, setIsEnabled] = useState(true);
  const [minAccountAgeDays, setMinAccountAgeDays] = useState(1);
  const [discountPct, setDiscountPct] = useState(50);
  const [validityDays, setValidityDays] = useState(14);
  const [emailSubject, setEmailSubject] = useState(
    "Exclusive 50% OFF Certificate Fee — Apply for Your Skyrovix Internship Today!"
  );
  const [emailMessage, setEmailMessage] = useState(
    "We noticed you registered your Skyrovix student account earlier — now apply for your first real-world virtual internship and enjoy an exclusive 50% OFF on your official Certificate Fee upon completion."
  );

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["admin-account-join-offers", adminId],
    enabled: Boolean(adminId),
    queryFn: async () => {
      const res = await getAccountOnlyStudentsAdminFn({ data: { adminId } });
      if (!settingsInit && res?.settings) {
        setIsEnabled(res.settings.is_enabled);
        setMinAccountAgeDays(Number(res.settings.min_account_age_days ?? 1));
        setDiscountPct(res.settings.discount_pct || 50);
        setValidityDays(res.settings.validity_days || 14);
        setEmailSubject(res.settings.email_subject);
        setEmailMessage(res.settings.email_message);
        setSettingsInit(true);
      }
      return res;
    },
  });

  const students = data?.students ?? [];
  const stats = data?.stats ?? {
    accountOnlyCount: 0,
    excludedNewAccountsCount: 0,
    offersSentCount: 0,
    convertedCount: 0,
    redeemedCount: 0,
    conversionRate: 0,
  };

  const saveSettingsMutation = useMutation({
    mutationFn: () =>
      updateAccountJoinOfferSettingsAdminFn({
        data: {
          adminId,
          isEnabled,
          minAccountAgeDays,
          discountPct,
          validityDays,
          emailSubject,
          emailMessage,
        },
      }),
    onSuccess: () => {
      toast.success("Account joining offer settings saved!");
      qc.invalidateQueries({ queryKey: ["admin-account-join-offers"] });
    },
    onError: (err: any) => toast.error(err?.message || "Failed to save settings"),
  });

  const sendOffersMutation = useMutation({
    mutationFn: (targetIds: string[]) =>
      sendAccountJoinOffersAdminFn({
        data: {
          adminId,
          userIds: targetIds,
          discountPct,
          validityDays,
          customSubject: emailSubject,
          customMessage: emailMessage,
        },
      }),
    onSuccess: (res) => {
      toast.success(
        `Sent ${res.sentCount} exclusive ${discountPct}% OFF Certificate Fee offer(s)${
          res.failedCount > 0 ? ` (${res.failedCount} skipped/failed)` : "!"
        }`
      );
      setSelectedUserIds([]);
      qc.invalidateQueries({ queryKey: ["admin-account-join-offers"] });
    },
    onError: (err: any) => toast.error(err?.message || "Failed to send joining offers"),
  });

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s: any) => {
      const appCount = Number(s.app_count || 0);
      const isConverted =
        appCount > 0 || s.offer_status === "applied" || s.offer_status === "redeemed";
      const hasOffer = Boolean(s.offer_id);

      if (filterMode === "not_sent" && (hasOffer || isConverted)) return false;
      if (filterMode === "sent_pending" && (!hasOffer || isConverted)) return false;
      if (filterMode === "converted" && !isConverted) return false;

      if (!q) return true;
      return (
        String(s.full_name || "").toLowerCase().includes(q) ||
        String(s.email || "").toLowerCase().includes(q) ||
        String(s.offer_code || "").toLowerCase().includes(q)
      );
    });
  }, [students, filterMode, search]);

  const eligibleUnnotifiedIds = useMemo(
    () =>
      students
        .filter((s: any) => Boolean(s.is_eligible_older_account) && Number(s.app_count || 0) === 0 && !s.offer_id && s.email)
        .map((s: any) => s.user_id),
    [students]
  );

  const selectableVisibleIds = useMemo(
    () =>
      filteredStudents
        .filter((s: any) => Boolean(s.is_eligible_older_account) && Number(s.app_count || 0) === 0 && s.email)
        .map((s: any) => s.user_id),
    [filteredStudents]
  );

  const toggleSelect = (uid: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const toggleSelectAllVisible = () => {
    if (selectableVisibleIds.length === 0) return;
    const allSelected = selectableVisibleIds.every((id) => selectedUserIds.includes(id));
    if (allSelected) {
      setSelectedUserIds((prev) => prev.filter((id) => !selectableVisibleIds.includes(id)));
    } else {
      setSelectedUserIds(Array.from(new Set([...selectedUserIds, ...selectableVisibleIds])));
    }
  };

  const previewHtml = useMemo(
    () =>
      getAccountJoinOfferEmailHtml({
        studentName: "Priya Sharma",
        offerCode: `JOIN${discountPct}-A8F21C`,
        discountPct,
        expiresAt: new Date(Date.now() + validityDays * 86400000).toISOString(),
        customMessage: emailMessage,
      }),
    [discountPct, validityDays, emailMessage]
  );

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border/60 rounded-2xl">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="size-10 rounded-xl bg-[#f95c4b]/10 text-[#f95c4b] flex items-center justify-center shrink-0">
              <Users className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground">Eligible Older Accounts</p>
              <p className="text-xl font-extrabold text-foreground">
                {stats.accountOnlyCount}
                {Number(stats.excludedNewAccountsCount || 0) > 0 && (
                  <span className="ml-1.5 text-[10px] font-semibold text-muted-foreground">
                    ({stats.excludedNewAccountsCount} new excluded)
                  </span>
                )}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 rounded-2xl">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="size-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
              <Mail className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground">50% Offers Emailed</p>
              <p className="text-xl font-extrabold text-foreground">{stats.offersSentCount}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 rounded-2xl">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="size-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground">Joined Internships</p>
              <p className="text-xl font-extrabold text-foreground">
                {stats.convertedCount}{" "}
                <span className="text-xs font-semibold text-emerald-600">({stats.conversionRate}%)</span>
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 rounded-2xl">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="size-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center shrink-0">
              <Award className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground">Certs Redeemed (50%)</p>
              <p className="text-xl font-extrabold text-foreground">{stats.redeemedCount}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Automation & Offer Configuration Card */}
      <Card className="border-[#f95c4b]/20 rounded-2xl overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-[#f95c4b] via-[#ee9590] to-[#181619]" />
        <CardContent className="p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Gift className="size-4 text-[#f95c4b]" />
                <h3 className="text-sm sm:text-base font-extrabold text-foreground">
                  Account-Only Joining Offer Settings (Certificate Fee Discount)
                </h3>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Invite <strong>older registered accounts</strong> (≥ {minAccountAgeDays} day(s) old, zero internship applications) with a personal account-locked{" "}
                <strong>{discountPct}% OFF Certificate Fee</strong> code. New user signups are excluded automatically.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPreviewOpen(true)}
                className="rounded-xl text-xs"
              >
                <Eye className="size-3.5 mr-1.5" />
                Preview Email
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => saveSettingsMutation.mutate()}
                disabled={saveSettingsMutation.isPending}
                className="rounded-xl text-xs bg-[#181619] hover:bg-[#2b272e] text-white"
              >
                {saveSettingsMutation.isPending ? (
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Save className="size-3.5 mr-1.5" />
                )}
                Save Settings
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2 border-t border-border/40">
            <div className="flex items-center justify-between rounded-xl border border-border/50 p-3 bg-muted/20">
              <div>
                <p className="text-xs font-bold">Enable Offer System</p>
                <p className="text-[11px] text-muted-foreground">Account-only 50% offer</p>
              </div>
              <Switch checked={isEnabled} onCheckedChange={setIsEnabled} />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Min Account Age (Days)</Label>
              <Input
                type="number"
                min={0}
                max={365}
                value={minAccountAgeDays}
                onChange={(e) => setMinAccountAgeDays(Math.max(0, Number(e.target.value) || 0))}
                className="h-9 rounded-xl text-xs"
              />
              <p className="text-[10px] text-muted-foreground">Excludes newer signups</p>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Certificate Discount (%)</Label>
              <Input
                type="number"
                min={5}
                max={95}
                value={discountPct}
                onChange={(e) => setDiscountPct(Number(e.target.value) || 50)}
                className="h-9 rounded-xl text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Offer Validity (Days)</Label>
              <Input
                type="number"
                min={1}
                max={180}
                value={validityDays}
                onChange={(e) => setValidityDays(Number(e.target.value) || 14)}
                className="h-9 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs font-bold">Email Subject</Label>
              <Input
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                className="h-9 rounded-xl text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold">Invitation Message</Label>
              <Textarea
                rows={2}
                value={emailMessage}
                onChange={(e) => setEmailMessage(e.target.value)}
                className="rounded-xl text-xs min-h-[38px]"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Account-Only Students List + One-Click Outreach */}
      <Card className="border-border/60 rounded-2xl">
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "all", label: `All (${students.length})` },
                { id: "not_sent", label: `Not Sent (${eligibleUnnotifiedIds.length})` },
                { id: "sent_pending", label: "Offer Sent (Pending Join)" },
                { id: "converted", label: "Joined Internship" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    filterMode === tab.id
                      ? "bg-[#181619] text-white"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, email, code..."
                  className="h-9 pl-8 rounded-xl text-xs w-56"
                />
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                className="h-9 rounded-xl text-xs"
              >
                <RefreshCw className={`size-3.5 mr-1 ${isFetching ? "animate-spin" : ""}`} />
                Refresh
              </Button>

              {selectedUserIds.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => sendOffersMutation.mutate(selectedUserIds)}
                  disabled={sendOffersMutation.isPending}
                  className="h-9 rounded-xl text-xs brand-gradient text-white font-bold"
                >
                  {sendOffersMutation.isPending ? (
                    <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                  ) : (
                    <Send className="size-3.5 mr-1.5" />
                  )}
                  Send 50% Offer ({selectedUserIds.length})
                </Button>
              )}

              {eligibleUnnotifiedIds.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => sendOffersMutation.mutate(eligibleUnnotifiedIds)}
                  disabled={sendOffersMutation.isPending}
                  className="h-9 rounded-xl text-xs bg-[#f95c4b] hover:bg-[#e04838] text-white font-bold"
                >
                  <Sparkles className="size-3.5 mr-1.5" />
                  Send to All Unnotified ({eligibleUnnotifiedIds.length})
                </Button>
              )}
            </div>
          </div>

          {isLoading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-[#f95c4b]" />
              Loading registered account-only students...
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="py-12 text-center border border-dashed rounded-2xl text-xs text-muted-foreground">
              No students match the current filter.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border/50">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40 text-muted-foreground uppercase text-[10px]">
                  <tr>
                    <th className="p-3 w-10">
                      <Checkbox
                        checked={
                          selectableVisibleIds.length > 0 &&
                          selectableVisibleIds.every((id) => selectedUserIds.includes(id))
                        }
                        onCheckedChange={toggleSelectAllVisible}
                      />
                    </th>
                    <th className="p-3">Student</th>
                    <th className="p-3">Registered</th>
                    <th className="p-3">Offer Code</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {filteredStudents.map((s: any) => {
                    const isEligible = Boolean(s.is_eligible_older_account) && Number(s.app_count || 0) === 0;
                    const isSelected = selectedUserIds.includes(s.user_id);
                    return (
                      <tr key={s.user_id} className="hover:bg-muted/20">
                        <td className="p-3">
                          <Checkbox
                            disabled={!isEligible || !s.email}
                            checked={isSelected}
                            onCheckedChange={() => toggleSelect(s.user_id)}
                          />
                        </td>
                        <td className="p-3">
                          <p className="font-bold text-foreground">{s.full_name || "Student"}</p>
                          <p className="text-[11px] text-muted-foreground">{s.email}</p>
                        </td>
                        <td className="p-3 text-muted-foreground whitespace-nowrap">
                          <div>{s.registered_at ? new Date(s.registered_at).toLocaleDateString("en-IN") : "-"}</div>
                          <div className="text-[10px] text-muted-foreground/80">
                            {Number(s.account_age_days || 0)}d ago
                          </div>
                        </td>
                        <td className="p-3 font-mono font-bold">
                          {s.offer_code ? (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-[#faf8f2] border border-[#f95c4b]/25 px-2 py-0.5 text-[#181619]">
                              {s.offer_code} ({s.discount_pct || 50}%)
                            </span>
                          ) : (
                            <span className="text-muted-foreground font-sans font-normal">Not issued</span>
                          )}
                        </td>
                        <td className="p-3">
                          {s.offer_status === "redeemed" ? (
                            <Badge className="bg-purple-500/15 text-purple-700 border-0 text-[10px]">
                              Cert Redeemed
                            </Badge>
                          ) : s.offer_status === "applied" || Number(s.app_count || 0) > 0 ? (
                            <Badge className="bg-emerald-500/15 text-emerald-700 border-0 text-[10px]">
                              Joined Internship
                            </Badge>
                          ) : s.offer_status === "active" ? (
                            <Badge className="bg-amber-500/15 text-amber-800 border-0 text-[10px]">
                              <Clock className="size-3 mr-1" />
                              Offer Active ({s.email_status})
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px]">
                              Account Only • No Offer
                            </Badge>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          {isEligible ? (
                            <Button
                              type="button"
                              size="sm"
                              variant={s.offer_id ? "outline" : "default"}
                              disabled={sendOffersMutation.isPending}
                              onClick={() => sendOffersMutation.mutate([s.user_id])}
                              className={`h-8 rounded-lg text-[11px] font-bold ${
                                s.offer_id
                                  ? ""
                                  : "bg-[#f95c4b] hover:bg-[#e04838] text-white"
                              }`}
                            >
                              <Send className="size-3 mr-1" />
                              {s.offer_id ? "Resend Offer" : "Send 50% Offer"}
                            </Button>
                          ) : (
                            <span className="text-[11px] font-semibold text-emerald-600">Converted</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Email Preview Modal */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>Account-Only 50% Certificate Offer Email Preview</DialogTitle>
            <DialogDescription>Subject: {emailSubject}</DialogDescription>
          </DialogHeader>
          <div className="border rounded-xl overflow-hidden bg-[#faf8f2]">
            <iframe
              title="Account Join Offer Email Preview"
              srcDoc={previewHtml}
              className="w-full h-[520px] border-0"
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
