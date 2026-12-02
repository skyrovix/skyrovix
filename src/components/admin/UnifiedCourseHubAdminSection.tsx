import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { EnterpriseCourseBuilder } from "@/components/admin/EnterpriseCourseBuilder";
import { toast } from "sonner";
import {
  Download,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  GraduationCap,
  Megaphone,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";

export type UnifiedAdminMode =
  | "course-builder"
  | "course-enrollments"
  | "course-announcements"
  | "unified-reports";

function getToken(): string {
  try {
    const raw = localStorage.getItem("skyrovix_auth_session");
    if (!raw) return "";
    return JSON.parse(raw)?.access_token || "";
  } catch {
    return "";
  }
}

async function sharedAdminFetch<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers || {});
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const base = (import.meta as any).env?.VITE_SHARED_API_URL || "/api";
  const res = await fetch(`${base}${path}`, { ...init, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

export function UnifiedCourseHubAdminSection({
  mode = "unified-reports",
}: {
  mode?: UnifiedAdminMode;
}) {
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [overview, setOverview] = useState<any>(null);
  const [courses, setCourses] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [reports, setReports] = useState<any>(null);
  const [staffEmail, setStaffEmail] = useState("");
  const [staffRole, setStaffRole] = useState("mentor");
  const [announcementText, setAnnouncementText] = useState("");
  const [announcementTarget, setAnnouncementTarget] = useState("course");

  const loadAll = async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const [ov, crs, enr, rep] = await Promise.all([
        sharedAdminFetch("/admin/unified-overview"),
        sharedAdminFetch("/admin/courses"),
        sharedAdminFetch("/admin/enrollments"),
        sharedAdminFetch("/admin/reports/summary"),
      ]);
      setOverview(ov);
      setCourses(crs.courses || []);
      setEnrollments(enr.enrollments || []);
      setReports(rep);
    } catch (err: any) {
      const msg = err.message || "Unable to reach shared API";
      if (msg.toLowerCase().includes("forbidden") || msg.toLowerCase().includes("unauthorized") || msg.toLowerCase().includes("role required")) {
        setAuthError(msg);
      }
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [mode]);

  const handleDeleteEnrollment = async (id: string) => {
    try {
      await sharedAdminFetch(`/admin/enrollments/${encodeURIComponent(id)}`, { method: "DELETE" });
      toast.success("Enrollment removed");
      loadAll();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleReviewCapstone = async (id: string, status: "Approved" | "Rejected") => {
    try {
      await sharedAdminFetch(`/admin/capstones/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      toast.success(`Capstone marked ${status}`);
      loadAll();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementText.trim()) return;
    try {
      await sharedAdminFetch("/admin/announcements", {
        method: "POST",
        body: JSON.stringify({
          text: announcementText.trim(),
          targetPlatform: announcementTarget,
        }),
      });
      toast.success("Announcement published");
      setAnnouncementText("");
      loadAll();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      await sharedAdminFetch(`/admin/announcements/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      toast.success("Announcement deleted");
      loadAll();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleAssignStaffRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffEmail.trim()) return;
    try {
      const list = await sharedAdminFetch<{ students: any[] }>(
        `/admin/students?q=${encodeURIComponent(staffEmail.trim())}`
      );
      const match = list.students?.find(
        (s) => s.email?.toLowerCase() === staffEmail.trim().toLowerCase()
      );
      if (!match) {
        toast.error("No user found with that email");
        return;
      }
      await sharedAdminFetch(`/admin/students/${encodeURIComponent(match.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ role: staffRole }),
      });
      toast.success(`Assigned '${staffRole}' role to ${match.email}`);
      setStaffEmail("");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleExportCsv = async (type: "payments" | "students" | "referrals") => {
    try {
      const token = getToken();
      const base = (import.meta as any).env?.VITE_SHARED_API_URL || "/api";
      const res = await fetch(`${base}/admin/reports/export.csv?type=${type}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `skyrovix_${type}_report.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const stats = overview?.stats || {};
  const capstones = overview?.capstones || [];
  const announcements = overview?.announcements || [];

  const headerMeta: Record<UnifiedAdminMode, { title: string; subtitle: string; showCourseLink: boolean }> = {
    "course-builder": {
      title: "Skyrovix Course — Course Builder & Pricing",
      subtitle: "Create, price, and manage Video Masterclasses and Text Courses for skyrovix.online.",
      showCourseLink: true,
    },
    "course-enrollments": {
      title: "Skyrovix Course — Enrollments & Capstones",
      subtitle: "Track student enrollments, lesson progress, and grade capstone submissions from skyrovix.online.",
      showCourseLink: true,
    },
    "course-announcements": {
      title: "Skyrovix Course — Announcements & Broadcasts",
      subtitle: "Publish announcements to skyrovix.online, skyrovix.in, or both student portals.",
      showCourseLink: true,
    },
    "unified-reports": {
      title: "Cross-Platform Reports & Staff RBAC",
      subtitle: "Combined analytics, revenue split (skyrovix.in vs skyrovix.online), CSV exports, and staff access roles.",
      showCourseLink: false,
    },
  };

  const meta = headerMeta[mode];

  const activeSessionEmail = (() => {
    try {
      const raw = localStorage.getItem("skyrovix_auth_session");
      return raw ? JSON.parse(raw)?.user?.email || "" : "";
    } catch {
      return "";
    }
  })();

  return (
    <div className="space-y-6">
      {authError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-bold">Admin / Staff Authorization Required</p>
            <p className="text-rose-700 mt-0.5">
              {authError}
              {activeSessionEmail ? ` — Current browser session is signed in as ${activeSessionEmail}.` : ""}
            </p>
          </div>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => {
              localStorage.removeItem("skyrovix_auth_session");
              window.location.href = "/auth?redirect=/admin";
            }}
          >
            Sign In as Admin
          </Button>
        </div>
      )}
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
        <div>
          <h2 className="text-xl font-bold text-[#181619] flex items-center gap-2">
            {mode === "unified-reports" ? (
              <FileSpreadsheet className="size-5 text-[#f95c4b]" />
            ) : (
              <GraduationCap className="size-5 text-[#FB4400]" />
            )}
            <span>{meta.title}</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">{meta.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadAll} disabled={loading}>
            <RefreshCw className={`size-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          {meta.showCourseLink && (
            <a
              href={
                typeof window !== "undefined" && window.location.hostname === "localhost"
                  ? "http://localhost:3000"
                  : "https://skyrovix.online"
              }
              target="_blank"
              rel="noreferrer"
            >
              <Button variant="outline" size="sm">
                <ExternalLink className="size-3.5 mr-1.5" />
                Open Course Site
              </Button>
            </a>
          )}
        </div>
      </div>

      {/* MODE 1: ENTERPRISE YOUTUBE COURSE BUILDER (skyrovix.online) */}
      {mode === "course-builder" && <EnterpriseCourseBuilder />}

      {/* MODE 2: COURSE ENROLLMENTS & CAPSTONES (skyrovix.online) */}
      {mode === "course-enrollments" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">Total Course Enrollments</CardDescription>
                <CardTitle className="text-2xl font-bold">{stats.totalCourseEnrollments || 0}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">Course Revenue</CardDescription>
                <CardTitle className="text-2xl font-bold">
                  ₹{Number(stats.courseRevenue || 0).toLocaleString("en-IN")}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">Capstone Submissions</CardDescription>
                <CardTitle className="text-2xl font-bold">{capstones.length}</CardTitle>
              </CardHeader>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="size-4 text-blue-600" />
                  Course Enrollments ({enrollments.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 max-h-[460px] overflow-y-auto">
                {enrollments.map((e) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{e.full_name || e.email || e.user_id}</div>
                      <div className="text-muted-foreground truncate">
                        {e.course_name || e.course_id} • {e.payment_gateway || "Direct"} • ₹{Number(e.amount_paid || 0)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="secondary">{e.progress_percent || 0}%</Badge>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:text-red-700"
                        onClick={() => handleDeleteEnrollment(e.id)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
                {enrollments.length === 0 && (
                  <p className="text-xs text-muted-foreground py-6 text-center">No course enrollments yet.</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Course Capstone Submissions ({capstones.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 max-h-[460px] overflow-y-auto">
                {capstones.map((cap: any) => (
                  <div key={cap.id} className="rounded-xl border border-slate-200/80 bg-white p-3 text-xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold truncate">{cap.title}</span>
                      <Badge variant="secondary">{cap.status}</Badge>
                    </div>
                    <div className="text-muted-foreground">
                      {cap.student_name || cap.student_email} • {cap.course_title || cap.course_id}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleReviewCapstone(cap.id, "Approved")}>
                        Approve
                      </Button>
                      <Button size="sm" variant="ghost" className="text-red-600" onClick={() => handleReviewCapstone(cap.id, "Rejected")}>
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
                {capstones.length === 0 && (
                  <p className="text-xs text-muted-foreground py-6 text-center">No course capstones submitted yet.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* MODE 3: COURSE ANNOUNCEMENTS */}
      {mode === "course-announcements" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Megaphone className="size-4 text-amber-600" />
                Publish Announcement
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateAnnouncement} className="space-y-3">
                <select
                  value={announcementTarget}
                  onChange={(e) => setAnnouncementTarget(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                >
                  <option value="course">Skyrovix Course (skyrovix.online)</option>
                  <option value="internship">Skyrovix Internship (skyrovix.in)</option>
                  <option value="all">Both Platforms (skyrovix.in + skyrovix.online)</option>
                </select>
                <Textarea
                  rows={3}
                  required
                  placeholder="Write announcement message..."
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                />
                <Button type="submit" size="sm" className="w-full">
                  Publish Announcement
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-base">Active Announcements ({announcements.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 max-h-[460px] overflow-y-auto">
              {announcements.map((a: any) => (
                <div
                  key={a.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] uppercase">
                        {a.target_platform}
                      </Badge>
                      <span className="text-muted-foreground">{a.author}</span>
                    </div>
                    <p className="text-slate-800">{a.text}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-600"
                    onClick={() => handleDeleteAnnouncement(a.id)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ))}
              {announcements.length === 0 && (
                <p className="text-xs text-muted-foreground py-6 text-center">No announcements published yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* MODE 4: UNIFIED REPORTS & STAFF RBAC */}
      {mode === "unified-reports" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">Combined Revenue (Both Sites)</CardDescription>
                <CardTitle className="text-2xl font-bold">
                  ₹{Number(stats.totalCombinedRevenue || 0).toLocaleString("en-IN")}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Internship: ₹{Number(stats.internshipRevenue || 0).toLocaleString("en-IN")} • Course: ₹{Number(stats.courseRevenue || 0).toLocaleString("en-IN")}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">Unified Student Accounts</CardDescription>
                <CardTitle className="text-2xl font-bold">{stats.totalUsers || 0}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {stats.totalInternshipApplications || 0} Internship Apps • {stats.totalCourseEnrollments || 0} Course Enrollments
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">Shared Referrals & Rewards</CardDescription>
                <CardTitle className="text-2xl font-bold">{stats.totalReferrals || 0}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {stats.convertedReferrals || 0} Converted • {stats.totalPointsAwarded || 0} Pts Credited
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">Export CSV Reports</CardDescription>
                <CardTitle className="text-base font-semibold pt-1">One-Click Downloads</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="outline" onClick={() => handleExportCsv("payments")}>
                  <Download className="size-3 mr-1" /> Payments
                </Button>
                <Button size="sm" variant="outline" onClick={() => handleExportCsv("students")}>
                  <Download className="size-3 mr-1" /> Students
                </Button>
                <Button size="sm" variant="outline" onClick={() => handleExportCsv("referrals")}>
                  <Download className="size-3 mr-1" /> Referrals
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <ShieldCheck className="size-4 text-emerald-600" />
                  Role-Based Access Control (RBAC)
                </CardTitle>
                <CardDescription className="text-xs">
                  Grant scoped staff permissions across the centralized Admin Panel.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAssignStaffRole} className="space-y-3">
                  <Input
                    type="email"
                    required
                    placeholder="Staff / Mentor Email"
                    value={staffEmail}
                    onChange={(e) => setStaffEmail(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <select
                      value={staffRole}
                      onChange={(e) => setStaffRole(e.target.value)}
                      className="h-9 flex-1 rounded-md border border-input bg-background px-3 text-xs"
                    >
                      <option value="mentor">Mentor (Task & Capstone Reviews)</option>
                      <option value="finance_admin">Finance Admin (Payments & Coupons)</option>
                      <option value="support">Support (Students & Referrals)</option>
                      <option value="admin">Admin (Full Platform Access)</option>
                      <option value="user">Demote to Student</option>
                    </select>
                    <Button type="submit" size="sm">Assign Role</Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Wallet className="size-4 text-emerald-600" />
                  Monthly Revenue by Platform
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 max-h-64 overflow-y-auto">
                {(reports?.monthlyRevenue || []).map((m: any, i: number) => (
                  <div key={i} className="flex items-center justify-between rounded-lg border p-2.5 text-xs">
                    <div className="flex items-center gap-2">
                      <Globe className="size-3.5 text-muted-foreground" />
                      <span className="font-semibold">{m.month}</span>
                      <Badge variant="secondary" className="text-[10px] uppercase">
                        {m.source_platform}
                      </Badge>
                    </div>
                    <span className="font-semibold">
                      {m.orders} orders • ₹{Number(m.revenue || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
                {(!reports?.monthlyRevenue || reports.monthlyRevenue.length === 0) && (
                  <p className="text-xs text-muted-foreground py-4 text-center">
                    Paid orders from skyrovix.in and skyrovix.online will appear here.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
