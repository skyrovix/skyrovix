import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { DOMAINS, getDomain } from "@/lib/constants";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  History,
  Loader2,
  Mail,
  RefreshCw,
  Save,
  Search,
  Send,
  Settings,
  Users,
  XCircle,
} from "lucide-react";

interface InactiveStudentRow {
  application_id: string;
  user_id: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  intern_id: string | null;
  domain: string;
  duration: number | null;
  submitted_count: number;
  approved_count: number;
  required_tasks: number;
  applied_at: string;
  last_submission_at: string | null;
  days_inactive: number;
  last_reminded_at: string | null;
  reminder_count: number;
  reminded_recently: boolean;
}

interface ReminderLogRow {
  id: string;
  application_id: string;
  student_name: string;
  student_email: string;
  intern_id: string | null;
  domain: string | null;
  days_inactive: number;
  tasks_submitted: number;
  total_tasks: number;
  subject: string;
  status: string;
  error_message: string | null;
  sent_at: string;
}

interface ReminderSettings {
  inactive_days_threshold: number;
  cooldown_days: number;
  include_zero_submissions: boolean | number;
  include_stalled_progress: boolean | number;
  auto_reminder_enabled: boolean | number;
  email_subject: string;
  email_message: string;
}

function getToken(): string {
  try {
    const raw = localStorage.getItem("skyrovix_auth_session");
    return raw ? JSON.parse(raw)?.access_token || "" : "";
  } catch {
    return "";
  }
}

async function reminderApi<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers || {});
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const base = (import.meta as any).env?.VITE_SHARED_API_URL || "/api";
  const res = await fetch(`${base}${path}`, { ...init, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

export function TaskRemindersSection() {
  const [activeTab, setActiveTab] = useState<"students" | "settings" | "logs">("students");
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [sending, setSending] = useState(false);

  const [daysFilter, setDaysFilter] = useState<number>(7);
  const [statusFilter, setStatusFilter] = useState<
    "all" | "not_sent" | "already_sent" | "never_submitted" | "stalled" | "eligible"
  >("all");
  const [domainFilter, setDomainFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [bypassCooldown, setBypassCooldown] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [summary, setSummary] = useState({
    totalInactive: 0,
    neverSubmittedCount: 0,
    stalledCount: 0,
    inactive14PlusCount: 0,
    inactive30PlusCount: 0,
    eligibleForReminderCount: 0,
    totalEmailsSent: 0,
  });
  const [students, setStudents] = useState<InactiveStudentRow[]>([]);
  const [logs, setLogs] = useState<ReminderLogRow[]>([]);
  const [settings, setSettings] = useState<ReminderSettings>({
    inactive_days_threshold: 7,
    cooldown_days: 7,
    include_zero_submissions: 1,
    include_stalled_progress: 1,
    auto_reminder_enabled: 0,
    email_subject: "Reminder: Complete & Submit Your Pending Skyrovix Internship Tasks ⏰",
    email_message:
      "Hi {{name}},\n\nWe noticed you haven't submitted any tasks for your {{domain}} internship ({{intern_id}}) in the last {{days}} days (Progress: {{submitted}}/{{total}} tasks submitted).\n\nLog in to your dashboard to submit your pending tasks: {{dashboard_url}}",
  });

  const loadData = async (customDays?: number) => {
    setLoading(true);
    try {
      const qDays = customDays ?? daysFilter;
      const data = await reminderApi(`/admin/task-reminders?days=${qDays}`);
      if (data.settings) {
        setSettings(data.settings);
        if (customDays === undefined && data.settings.inactive_days_threshold) {
          setDaysFilter(Number(data.settings.inactive_days_threshold));
        }
      }
      setSummary(data.summary || {});
      setStudents(data.students || []);
      setLogs(data.logs || []);
    } catch (err: any) {
      toast.error(err.message || "Failed to load inactive task reminder data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const notSentCount = useMemo(
    () => students.filter((s) => !s.last_reminded_at && Number(s.reminder_count || 0) === 0).length,
    [students]
  );
  const alreadySentCount = useMemo(
    () => students.filter((s) => Boolean(s.last_reminded_at) || Number(s.reminder_count || 0) > 0).length,
    [students]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      const isNeverReminded = !s.last_reminded_at && Number(s.reminder_count || 0) === 0;
      if (statusFilter === "not_sent" && !isNeverReminded) return false;
      if (statusFilter === "already_sent" && isNeverReminded) return false;
      if (statusFilter === "never_submitted" && s.submitted_count > 0) return false;
      if (statusFilter === "stalled" && s.submitted_count === 0) return false;
      if (statusFilter === "eligible" && s.reminded_recently) return false;
      if (domainFilter !== "all" && s.domain !== domainFilter) return false;
      if (q) {
        const match =
          (s.full_name || "").toLowerCase().includes(q) ||
          (s.email || "").toLowerCase().includes(q) ||
          (s.intern_id || "").toLowerCase().includes(q) ||
          (s.domain || "").toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [students, statusFilter, domainFilter, searchQuery]);

  const toggleSelect = (appId: string) => {
    setSelectedIds((prev) =>
      prev.includes(appId) ? prev.filter((id) => id !== appId) : [...prev, appId]
    );
  };

  const selectAllVisible = () => {
    const visibleIds = filteredStudents.map((s) => s.application_id);
    if (visibleIds.every((id) => selectedIds.includes(id)) && visibleIds.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleIds);
    }
  };

  const selectEligibleBatch = (limit = 50) => {
    const eligible = filteredStudents
      .filter((s) => !s.reminded_recently)
      .slice(0, limit)
      .map((s) => s.application_id);
    setSelectedIds(eligible);
    toast.info(`Selected ${eligible.length} students not reminded within cooldown window`);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await reminderApi("/admin/task-reminders/settings", {
        method: "PUT",
        body: JSON.stringify({
          inactive_days_threshold: Number(settings.inactive_days_threshold || 7),
          cooldown_days: Number(settings.cooldown_days ?? 7),
          include_zero_submissions: Boolean(settings.include_zero_submissions),
          include_stalled_progress: Boolean(settings.include_stalled_progress),
          auto_reminder_enabled: Boolean(settings.auto_reminder_enabled),
          email_subject: settings.email_subject,
          email_message: settings.email_message,
        }),
      });
      if (res.settings) setSettings(res.settings);
      const nextDays = Number(settings.inactive_days_threshold || 7);
      setDaysFilter(nextDays);
      toast.success("Task Reminder settings saved!");
      await loadData(nextDays);
    } catch (err: any) {
      toast.error(err.message || "Failed to save settings");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSendReminders = async (idsToSend: string[]) => {
    if (!idsToSend.length) {
      toast.error("Select at least one inactive student");
      return;
    }
    if (
      idsToSend.length > 5 &&
      !confirm(`Send task reminder emails to ${idsToSend.length} inactive students now?`)
    ) {
      return;
    }
    setSending(true);
    try {
      const res = await reminderApi("/admin/task-reminders/send", {
        method: "POST",
        body: JSON.stringify({
          applicationIds: idsToSend,
          customSubject: settings.email_subject,
          customMessage: settings.email_message,
          dashboardUrl: `${window.location.origin}/dashboard`,
          bypassCooldown,
        }),
      });
      const parts = [`Sent: ${res.sentCount}`];
      if (res.skippedCooldownCount) parts.push(`Skipped (cooldown): ${res.skippedCooldownCount}`);
      if (res.failedCount) parts.push(`Failed: ${res.failedCount}`);
      const firstErr = res.results?.find((r: any) => !r.success && r.error)?.error;
      if (res.sentCount > 0) toast.success(`Task reminders processed — ${parts.join(", ")}`);
      else toast.warning(`Reminder summary — ${parts.join(", ")}${firstErr ? ` (${firstErr})` : ""}`, { duration: 7000 });
      setSelectedIds([]);
      await loadData();
    } catch (err: any) {
      toast.error(err.message || "Failed to send reminders");
    } finally {
      setSending(false);
    }
  };

  const previewRendered = useMemo(() => {
    const sample = filteredStudents[0] || {
      full_name: "Priya Sharma",
      domain: "fullstack",
      intern_id: "SKX-2026-1042",
      days_inactive: 12,
      submitted_count: 1,
      required_tasks: 5,
    };
    const render = (t: string) =>
      String(t || "")
        .replaceAll("{{name}}", sample.full_name || "Student")
        .replaceAll("{{domain}}", getDomain(sample.domain)?.name || sample.domain || "Internship")
        .replaceAll("{{intern_id}}", sample.intern_id || "SKX-INTERN")
        .replaceAll("{{days}}", String(sample.days_inactive ?? 12))
        .replaceAll("{{submitted}}", String(sample.submitted_count ?? 0))
        .replaceAll("{{total}}", String(sample.required_tasks ?? 5))
        .replaceAll("{{dashboard_url}}", `${typeof window !== "undefined" ? window.location.origin : "https://skyrovix.in"}/dashboard`);
    return {
      subject: render(settings.email_subject),
      body: render(settings.email_message),
    };
  }, [settings.email_subject, settings.email_message, filteredStudents]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Clock className="size-5 text-[#f95c4b]" />
            Inactive Task Submitters &amp; Email Reminders
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Track how many students haven&apos;t submitted internship tasks for {daysFilter}+ days, configure reminder rules, and send direct email nudges.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => loadData()} disabled={loading} className="rounded-xl">
            <RefreshCw className={`size-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          {selectedIds.length > 0 && (
            <Button
              size="sm"
              disabled={sending}
              onClick={() => handleSendReminders(selectedIds)}
              className="brand-gradient text-white border-0 rounded-xl shadow-md gap-1.5 font-bold"
            >
              {sending ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
              Send Mail ({selectedIds.length})
            </Button>
          )}
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="rounded-2xl border-amber-200/70 bg-amber-50/50 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">Inactive ({daysFilter}+ Days)</p>
          <p className="text-2xl font-black text-amber-900 mt-1">{summary.totalInactive}</p>
          <p className="text-[10px] text-amber-700 mt-0.5">Pending task submitters</p>
        </Card>

        <Card className="rounded-2xl border-rose-200/70 bg-rose-50/50 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-rose-800">0 Tasks Submitted</p>
          <p className="text-2xl font-black text-rose-700 mt-1">{summary.neverSubmittedCount}</p>
          <p className="text-[10px] text-rose-600 mt-0.5">Never started submissions</p>
        </Card>

        <Card className="rounded-2xl border-orange-200/70 bg-orange-50/50 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-orange-800">Stalled Mid-Way</p>
          <p className="text-2xl font-black text-orange-700 mt-1">{summary.stalledCount}</p>
          <p className="text-[10px] text-orange-600 mt-0.5">Submitted &ge;1, paused</p>
        </Card>

        <Card className="rounded-2xl border-slate-200/80 bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">14+ Days Idle</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{summary.inactive14PlusCount}</p>
          <p className="text-[10px] text-slate-500 mt-0.5">High drop-off risk</p>
        </Card>

        <Card className="rounded-2xl border-slate-200/80 bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">30+ Days Idle</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{summary.inactive30PlusCount}</p>
          <p className="text-[10px] text-slate-500 mt-0.5">Long-term inactive</p>
        </Card>

        <Card className="rounded-2xl border-emerald-200/70 bg-emerald-50/50 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">Reminders Sent</p>
          <p className="text-2xl font-black text-emerald-700 mt-1">{summary.totalEmailsSent}</p>
          <p className="text-[10px] text-emerald-600 mt-0.5">Ready now: {summary.eligibleForReminderCount}</p>
        </Card>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("students")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
            activeTab === "students" ? "bg-[#07284a] text-white shadow-sm" : "bg-white border text-slate-600 hover:text-slate-900"
          }`}
        >
          <Users className="size-3.5" />
          Inactive Students ({filteredStudents.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("settings")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
            activeTab === "settings" ? "bg-[#07284a] text-white shadow-sm" : "bg-white border text-slate-600 hover:text-slate-900"
          }`}
        >
          <Settings className="size-3.5" />
          Reminder Settings &amp; Email Template
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("logs")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
            activeTab === "logs" ? "bg-[#07284a] text-white shadow-sm" : "bg-white border text-slate-600 hover:text-slate-900"
          }`}
        >
          <History className="size-3.5" />
          Sent Reminder Logs ({logs.length})
        </button>
      </div>

      {/* TAB 1: INACTIVE STUDENTS QUEUE */}
      {activeTab === "students" && (
        <div className="space-y-4">
          {/* Quick Reminder Status Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "all", label: `All Inactive (${students.length})` },
              { id: "not_sent", label: `Not Sent Yet (${notSentCount})` },
              { id: "already_sent", label: `Already Reminded (${alreadySentCount})` },
              { id: "never_submitted", label: `0 Submissions (${summary.neverSubmittedCount})` },
              { id: "stalled", label: `Stalled Mid-Way (${summary.stalledCount})` },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => {
                  setStatusFilter(pill.id as any);
                  setSelectedIds([]);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  statusFilter === pill.id
                    ? pill.id === "not_sent"
                      ? "bg-[#f95c4b] text-white shadow-sm"
                      : "bg-[#181619] text-white shadow-sm"
                    : "bg-white border border-slate-200/80 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200/80">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="size-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, email, intern ID..."
                  className="pl-8 h-9 w-56 text-xs rounded-xl"
                />
              </div>

              <select
                value={daysFilter}
                onChange={(e) => {
                  const d = Number(e.target.value);
                  setDaysFilter(d);
                  loadData(d);
                }}
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs font-semibold"
              >
                <option value={3}>3+ Days Inactive</option>
                <option value={7}>7+ Days Inactive</option>
                <option value={14}>14+ Days Inactive</option>
                <option value={30}>30+ Days Inactive</option>
                <option value={60}>60+ Days Inactive</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as any);
                  setSelectedIds([]);
                }}
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs font-semibold"
              >
                <option value="all">All Inactive ({students.length})</option>
                <option value="not_sent">Not Sent Yet / Never Reminded ({notSentCount})</option>
                <option value="already_sent">Already Reminded ({alreadySentCount})</option>
                <option value="never_submitted">0 Submissions Only</option>
                <option value="stalled">Stalled Mid-Way Only</option>
                <option value="eligible">Ready to Remind (Past Cooldown)</option>
              </select>

              <select
                value={domainFilter}
                onChange={(e) => setDomainFilter(e.target.value)}
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs font-semibold"
              >
                <option value="all">All Domains</option>
                {DOMAINS.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer mr-1">
                <Checkbox
                  checked={bypassCooldown}
                  onCheckedChange={(v) => setBypassCooldown(Boolean(v))}
                />
                <span>Override {settings.cooldown_days}d cooldown</span>
              </label>

              <Button size="sm" variant="outline" onClick={() => selectEligibleBatch(25)} className="h-9 text-xs rounded-xl">
                Select Next 25 Eligible
              </Button>

              {notSentCount > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const notSentIds = filteredStudents
                      .filter((s) => !s.last_reminded_at && Number(s.reminder_count || 0) === 0)
                      .slice(0, 25)
                      .map((s) => s.application_id);
                    setSelectedIds(notSentIds);
                    toast.info(`Selected ${notSentIds.length} student(s) who have never been sent a reminder`);
                  }}
                  className="h-9 text-xs rounded-xl border-[#f95c4b]/40 text-[#f95c4b] hover:bg-[#f95c4b]/5"
                >
                  Select 25 Not Sent
                </Button>
              )}

              <Button
                size="sm"
                disabled={sending || selectedIds.length === 0}
                onClick={() => handleSendReminders(selectedIds)}
                className="h-9 text-xs rounded-xl bg-[#f95c4b] hover:bg-[#e54b3b] text-white font-bold gap-1.5"
              >
                {sending ? <Loader2 className="size-3.5 animate-spin" /> : <Mail className="size-3.5" />}
                Email Selected ({selectedIds.length})
              </Button>
            </div>
          </div>

          <Card className="rounded-2xl border-slate-200/80 overflow-hidden bg-white">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4 w-10">
                        <Checkbox
                          checked={
                            filteredStudents.length > 0 &&
                            filteredStudents.every((s) => selectedIds.includes(s.application_id))
                          }
                          onCheckedChange={selectAllVisible}
                        />
                      </th>
                      <th className="py-3 px-3">Student</th>
                      <th className="py-3 px-3">Domain / ID</th>
                      <th className="py-3 px-3">Tasks Submitted</th>
                      <th className="py-3 px-3">Inactive Since</th>
                      <th className="py-3 px-3">Reminder History</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loading ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-muted-foreground">
                          <Loader2 className="size-6 animate-spin mx-auto mb-2 text-[#f95c4b]" />
                          Scanning student task submissions...
                        </td>
                      </tr>
                    ) : filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-muted-foreground">
                          <CheckCircle2 className="size-8 mx-auto mb-2 text-emerald-500" />
                          No students match this inactivity filter!
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.slice(0, 200).map((s) => {
                        const checked = selectedIds.includes(s.application_id);
                        return (
                          <tr key={s.application_id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3 px-4">
                              <Checkbox
                                checked={checked}
                                onCheckedChange={() => toggleSelect(s.application_id)}
                              />
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-bold text-slate-900">{s.full_name}</div>
                              <div className="text-[11px] text-slate-500">{s.email}</div>
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-semibold text-slate-700">
                                {getDomain(s.domain)?.name || s.domain}
                              </div>
                              <div className="font-mono text-[10px] text-slate-400">
                                {s.intern_id || s.application_id.slice(0, 8)}
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <Badge
                                variant={s.submitted_count === 0 ? "destructive" : "secondary"}
                                className="text-[10px] font-bold"
                              >
                                {s.submitted_count} / {s.required_tasks} Submitted
                              </Badge>
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                {s.last_submission_at
                                  ? `Last: ${new Date(s.last_submission_at).toLocaleDateString("en-IN")}`
                                  : `Joined: ${new Date(s.applied_at).toLocaleDateString("en-IN")}`}
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                                  s.days_inactive >= 30
                                    ? "bg-rose-100 text-rose-700"
                                    : s.days_inactive >= 14
                                    ? "bg-orange-100 text-orange-700"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                <AlertTriangle className="size-3" />
                                {s.days_inactive} days
                              </span>
                            </td>
                            <td className="py-3 px-3">
                              {s.reminder_count > 0 ? (
                                <div>
                                  <span className="font-semibold text-emerald-700">
                                    Sent {s.reminder_count}x
                                  </span>
                                  {s.last_reminded_at && (
                                    <span className="block text-[10px] text-slate-400">
                                      Last: {new Date(s.last_reminded_at).toLocaleDateString("en-IN")}
                                      {s.reminded_recently ? " (Cooldown)" : ""}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-slate-400">Never reminded</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={sending || (s.reminded_recently && !bypassCooldown)}
                                onClick={() => handleSendReminders([s.application_id])}
                                className="h-8 text-xs rounded-xl gap-1"
                              >
                                <Send className="size-3 text-[#f95c4b]" />
                                {s.reminded_recently && !bypassCooldown ? "In Cooldown" : "Send Mail"}
                              </Button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              {filteredStudents.length > 200 && (
                <div className="p-3 text-center text-[11px] text-slate-500 border-t bg-slate-50">
                  Showing first 200 of {filteredStudents.length} matching inactive students. Use filters or search to narrow down.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: REMINDER SETTINGS & TEMPLATE */}
      {activeTab === "settings" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Settings className="size-4 text-[#f95c4b]" />
                Task Inactivity &amp; Email Reminder Rules
              </CardTitle>
              <CardDescription className="text-xs">
                Configure when students are flagged as inactive and customize the reminder email sent to them.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveSettings} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Default Inactivity Days *</Label>
                    <Input
                      type="number"
                      min={1}
                      max={365}
                      value={settings.inactive_days_threshold}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          inactive_days_threshold: Math.max(1, Number(e.target.value) || 7),
                        }))
                      }
                      className="h-10 rounded-xl font-bold"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Email Cooldown (Days)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={90}
                      value={settings.cooldown_days}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          cooldown_days: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="h-10 rounded-xl font-bold"
                    />
                  </div>
                </div>

                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between rounded-xl border p-3">
                    <div>
                      <p className="text-xs font-bold">Include 0-Submission Students</p>
                      <p className="text-[11px] text-muted-foreground">Students who enrolled but never submitted any task</p>
                    </div>
                    <Switch
                      checked={Boolean(settings.include_zero_submissions)}
                      onCheckedChange={(v) => setSettings((s) => ({ ...s, include_zero_submissions: v }))}
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-xl border p-3">
                    <div>
                      <p className="text-xs font-bold">Include Stalled Students</p>
                      <p className="text-[11px] text-muted-foreground">Submitted at least 1 task, then paused</p>
                    </div>
                    <Switch
                      checked={Boolean(settings.include_stalled_progress)}
                      onCheckedChange={(v) => setSettings((s) => ({ ...s, include_stalled_progress: v }))}
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-xl border p-3">
                    <div>
                      <p className="text-xs font-bold">Enable Auto-Reminder Schedule Flag</p>
                      <p className="text-[11px] text-muted-foreground">Marks automated follow-ups active in system settings</p>
                    </div>
                    <Switch
                      checked={Boolean(settings.auto_reminder_enabled)}
                      onCheckedChange={(v) => setSettings((s) => ({ ...s, auto_reminder_enabled: v }))}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Email Subject *</Label>
                  <Input
                    required
                    value={settings.email_subject}
                    onChange={(e) => setSettings((s) => ({ ...s, email_subject: e.target.value }))}
                    className="h-10 rounded-xl text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold">Email Message Body *</Label>
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {"{{name}} {{domain}} {{intern_id}} {{days}} {{submitted}} {{total}} {{dashboard_url}}"}
                    </span>
                  </div>
                  <Textarea
                    rows={7}
                    required
                    value={settings.email_message}
                    onChange={(e) => setSettings((s) => ({ ...s, email_message: e.target.value }))}
                    className="rounded-xl text-xs"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={savingSettings}
                  className="w-full brand-gradient text-white border-0 rounded-xl h-10 font-bold gap-2"
                >
                  {savingSettings ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                  Save Reminder Settings
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="text-base">Live Email Preview</CardTitle>
              <CardDescription className="text-xs">
                Rendered preview using real inactive student variables
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-xl border bg-slate-50 p-3 text-xs">
                <span className="font-bold text-slate-500">Subject: </span>
                <span className="font-semibold text-slate-900">{previewRendered.subject}</span>
              </div>
              <div className="rounded-xl border bg-white p-4 text-xs whitespace-pre-wrap leading-relaxed text-slate-700 min-h-[220px]">
                {previewRendered.body}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 3: SENT REMINDER LOGS */}
      {activeTab === "logs" && (
        <Card className="rounded-2xl overflow-hidden bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <History className="size-4 text-emerald-600" />
              Task Reminder Delivery Log
            </CardTitle>
            <CardDescription className="text-xs">
              Audit trail of reminder emails triggered for students with pending task submissions.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-bold border-y border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Sent At</th>
                    <th className="py-3 px-3">Student</th>
                    <th className="py-3 px-3">Domain</th>
                    <th className="py-3 px-3">Days Inactive</th>
                    <th className="py-3 px-3">Tasks</th>
                    <th className="py-3 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-muted-foreground">
                        No reminder emails have been sent yet.
                      </td>
                    </tr>
                  ) : (
                    logs.map((l) => (
                      <tr key={l.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4 text-slate-500">
                          {new Date(l.sent_at).toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900">{l.student_name}</div>
                          <div className="text-[11px] text-slate-500">{l.student_email}</div>
                        </td>
                        <td className="py-3 px-3 capitalize">{l.domain || "—"}</td>
                        <td className="py-3 px-3 font-semibold">{l.days_inactive} days</td>
                        <td className="py-3 px-3">
                          {l.tasks_submitted} / {l.total_tasks}
                        </td>
                        <td className="py-3 px-3">
                          {l.status === "sent" ? (
                            <Badge className="bg-emerald-100 text-emerald-700 border-0 text-[10px] gap-1">
                              <CheckCircle2 className="size-3" /> Sent
                            </Badge>
                          ) : (
                            <div>
                              <Badge variant="destructive" className="text-[10px] gap-1">
                                <XCircle className="size-3" /> Failed
                              </Badge>
                              {l.error_message && (
                                <span className="block text-[10px] text-rose-600 mt-0.5 max-w-xs truncate">
                                  {l.error_message}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
