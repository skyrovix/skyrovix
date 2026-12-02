import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { getMyProjectsDashboardFn, markProjectNotificationsReadFn } from "@/lib/projects";
import { getPublicSiteUrl } from "@/lib/constants";
import {
  ProjectCompletionCert,
  ProjectSkillAchievementCert,
  downloadPdf,
  printPdfDocument,
} from "@/components/project-pdf-docs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderGit2,
  Loader2,
  MessageSquare,
  Printer,
  RefreshCw,
  Rocket,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  not_started: { label: "Not Started", cls: "bg-slate-100 text-slate-700 border-slate-200" },
  in_progress: { label: "In Progress", cls: "bg-sky-50 text-sky-700 border-sky-200" },
  submitted: { label: "Submitted", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  under_review: { label: "Under Review", cls: "bg-purple-50 text-purple-700 border-purple-200" },
  revision_required: { label: "Revision Required", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  approved: { label: "Approved", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  rejected: { label: "Rejected", cls: "bg-rose-50 text-rose-700 border-rose-200" },
};

export function MyProjectsSection() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [expandedFeedbackId, setExpandedFeedbackId] = useState<string | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["my-projects-dashboard"],
    queryFn: async () => await getMyProjectsDashboardFn(),
  });

  const stats = data?.stats || {
    totalProjects: 0,
    inProgress: 0,
    submitted: 0,
    underReview: 0,
    revisionRequired: 0,
    approved: 0,
    rejected: 0,
    certificatesEarned: 0,
  };
  const items = data?.items || [];
  const notifications = data?.notifications || [];
  const unreadNotifs = notifications.filter((n: any) => !n.is_read);

  const filteredItems = items.filter((item: any) => {
    if (statusFilter === "all") return true;
    if (statusFilter === "in_progress") {
      return item.status === "in_progress" || item.status === "not_started";
    }
    return item.status === statusFilter;
  });

  const handleMarkAllRead = async () => {
    try {
      await markProjectNotificationsReadFn({ data: {} });
      toast.success("Notifications marked as read");
      refetch();
    } catch {}
  };

  const makeCompletionDoc = (item: any, cert: any) => {
    const verifyUrl = `${getPublicSiteUrl()}/verify-certificate?cert=${cert.cert_id}`;
    return (
      <ProjectCompletionCert
        participantName={cert.participant_name}
        projectId={item.projectCode || item.projectId}
        projectTitle={cert.project_title}
        industry={cert.industry}
        difficulty={cert.difficulty || item.difficulty}
        technologies={cert.technologies || item.technologies}
        finalScore={Number(cert.final_score)}
        certId={cert.cert_id}
        completionDate={cert.completion_date || cert.issued_at}
        evaluationUrl={verifyUrl}
      />
    );
  };

  const makeSkillDoc = (item: any, cert: any) => {
    const verifyUrl = `${getPublicSiteUrl()}/verify-certificate?cert=${cert.cert_id}`;
    return (
      <ProjectSkillAchievementCert
        participantName={cert.participant_name}
        projectTitle={cert.project_title}
        domain={cert.industry}
        evaluatedSkills={cert.evaluated_skills || item.technologies}
        achievementLevel={cert.achievement_level || "Proficient"}
        evaluationScore={Number(cert.final_score)}
        certId={cert.cert_id}
        issueDate={cert.issued_at || cert.completion_date}
        evaluationUrl={verifyUrl}
      />
    );
  };

  if (isLoading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center gap-3">
        <Loader2 className="size-7 animate-spin text-[#7c3aed]" />
        <p className="text-xs font-semibold text-slate-500">Loading My Projects workspace...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#7c3aed]">
            SKILL VALIDATION • MY PROJECTS
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0f172a] mt-0.5">
            My Project Challenges
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Track enrolled projects, submit deliverables, respond to mentor feedback, and download your dual certificates.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="rounded-xl text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="size-3.5 mr-1.5" /> Refresh
          </Button>
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0f172a] hover:bg-[#7c3aed] text-white text-xs font-bold transition"
          >
            <Rocket className="size-3.5" /> Browse Projects
          </Link>
        </div>
      </div>

      {/* 7 Required Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: "Total Projects", val: stats.totalProjects, filter: "all", cls: "border-slate-200 text-[#0f172a]" },
          { label: "In Progress", val: stats.inProgress, filter: "in_progress", cls: "border-sky-200 text-sky-700 bg-sky-50/40" },
          { label: "Submitted", val: stats.submitted, filter: "submitted", cls: "border-indigo-200 text-indigo-700 bg-indigo-50/40" },
          { label: "Under Review", val: stats.underReview, filter: "under_review", cls: "border-purple-200 text-purple-700 bg-purple-50/40" },
          { label: "Revision Req.", val: stats.revisionRequired, filter: "revision_required", cls: "border-amber-200 text-amber-800 bg-amber-50/40" },
          { label: "Approved", val: stats.approved, filter: "approved", cls: "border-emerald-200 text-emerald-700 bg-emerald-50/40" },
          { label: "Certificates", val: stats.certificatesEarned, filter: "approved", cls: "border-purple-300 text-[#7c3aed] bg-purple-50" },
        ].map((box) => (
          <button
            key={box.label}
            type="button"
            onClick={() => setStatusFilter(box.filter)}
            className={`rounded-2xl border p-3.5 text-left transition hover:shadow-sm cursor-pointer bg-white ${box.cls} ${
              statusFilter === box.filter ? "ring-2 ring-[#7c3aed]/30" : ""
            }`}
          >
            <p className="text-[10px] font-bold uppercase tracking-wider opacity-75 truncate">{box.label}</p>
            <p className="text-xl font-extrabold mt-1">{box.val}</p>
          </button>
        ))}
      </div>

      {/* Project Notifications Strip */}
      {notifications.length > 0 && (
        <Card className="rounded-2xl border-purple-200 bg-purple-50/40">
          <CardContent className="p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold text-[#0f172a] inline-flex items-center gap-1.5">
                <Bell className="size-3.5 text-[#7c3aed]" />
                Recent Project Updates ({unreadNotifs.length} unread)
              </p>
              {unreadNotifs.length > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-[11px] font-bold text-[#7c3aed] hover:underline cursor-pointer"
                >
                  Mark all read
                </button>
              )}
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {notifications.slice(0, 4).map((n: any) => (
                <div
                  key={n.id}
                  className={`rounded-xl border px-3 py-2 text-xs bg-white ${
                    n.is_read ? "border-slate-200 opacity-75" : "border-purple-300 shadow-2xs"
                  }`}
                >
                  <p className="font-bold text-[#0f172a]">{n.title}</p>
                  <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">{n.message}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Enrolled Projects List */}
      {filteredItems.length === 0 ? (
        <Card className="rounded-3xl border border-dashed border-slate-300 bg-white">
          <CardContent className="py-16 text-center space-y-3">
            <FolderGit2 className="size-10 mx-auto text-slate-300" />
            <p className="text-sm font-extrabold text-[#0f172a]">
              {items.length === 0 ? "You haven't started any project challenges yet" : "No projects match this filter"}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Pick a domain from our 17 industry tracks, build a real-world project, and earn your dual SKYROVIX certificates.
            </p>
            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0f172a] text-white text-xs font-bold hover:bg-[#7c3aed] transition"
            >
              <Rocket className="size-3.5" /> Explore Project Challenges
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item: any) => {
            const st = STATUS_BADGE[item.status] || STATUS_BADGE.in_progress;
            const evalData = item.evaluation;
            const showFeedback = expandedFeedbackId === item.projectId;

            return (
              <Card key={item.enrollmentId} className="rounded-3xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
                <CardContent className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge className="rounded-lg bg-purple-50 text-[#7c3aed] border-purple-200 text-[10px] font-bold">
                          {item.domainName}
                        </Badge>
                        <Badge variant="outline" className="rounded-lg capitalize text-[10px] font-bold">
                          {item.difficulty}
                        </Badge>
                        <Badge variant="outline" className={`rounded-lg text-[10px] font-bold ${st.cls}`}>
                          {st.label}
                        </Badge>
                        <span className="text-[10px] font-mono text-slate-400 font-bold">{item.projectCode}</span>
                      </div>
                      <h3 className="text-base sm:text-lg font-extrabold text-[#0f172a]">{item.title}</h3>
                      {item.submission?.project_title && item.submission.project_title !== item.title && (
                        <p className="text-xs font-semibold text-[#7c3aed]">
                          Submission: {item.submission.project_title}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 pt-1">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3.5 text-[#f95c4b]" /> {item.estimatedDuration}
                        </span>
                        {evalData && (
                          <span className="inline-flex items-center gap-1 font-bold text-[#0f172a]">
                            <CheckCircle2 className="size-3.5 text-emerald-500" /> Score: {evalData.total_score}/100
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Link
                        to="/projects/$id"
                        params={{ id: item.projectId }}
                        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#0f172a]"
                      >
                        <BookOpen className="size-3.5" /> Instructions
                      </Link>

                      {item.status !== "approved" && (
                        <Link
                          to="/projects/$id/submit"
                          params={{ id: item.projectId }}
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-gradient-to-r from-[#f95c4b] to-[#7c3aed] text-white text-xs font-bold shadow-xs hover:opacity-95"
                        >
                          <Rocket className="size-3.5" />
                          {item.status === "revision_required"
                            ? "Resubmit Revised Work"
                            : item.submission
                            ? "Edit Submission"
                            : "Submit Work"}
                        </Link>
                      )}

                      {evalData?.feedback && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setExpandedFeedbackId(showFeedback ? null : item.projectId)}
                          className="rounded-xl text-xs font-bold cursor-pointer"
                        >
                          <MessageSquare className="size-3.5 mr-1 text-[#7c3aed]" />
                          {showFeedback ? "Hide Feedback" : "View Feedback"}
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-semibold text-slate-500">
                      <span>Milestone Progress</span>
                      <span className="font-bold text-[#0f172a]">{item.progressPercent}%</span>
                    </div>
                    <Progress value={item.progressPercent} className="h-1.5" />
                  </div>

                  {/* Expanded Evaluation Feedback + Score Breakdown */}
                  {showFeedback && evalData && (
                    <div className="rounded-2xl border border-slate-200 bg-[#FAF8F5] p-4 space-y-3">
                      <p className="text-xs font-bold text-[#0f172a]">Reviewer Feedback ({evalData.total_score}/100)</p>
                      <p className="text-xs text-slate-700 leading-relaxed">{evalData.feedback}</p>
                      {item.scores?.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                          {item.scores.map((sc: any) => (
                            <div key={sc.id} className="rounded-xl border border-slate-200 bg-white p-2 text-center">
                              <p className="text-[10px] font-bold text-slate-500 truncate">{sc.criteria_label}</p>
                              <p className="text-xs font-extrabold text-[#0f172a]">
                                {sc.awarded_marks}/{sc.max_marks}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Dual Independent Certificate Downloads */}
                  {(item.completionCert || item.skillCert) && (
                    <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                      {item.completionCert && (
                        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#f95c4b] flex items-center gap-1">
                              <Award className="size-3" /> Project Completion Certificate
                            </p>
                            <p className="text-xs font-mono font-bold text-[#0f172a] truncate mt-0.5">
                              {item.completionCert.cert_id}
                            </p>
                          </div>
                          {item.completionCert.is_revoked ? (
                            <Badge className="bg-rose-50 text-rose-700 border-rose-200 text-[10px]">Revoked</Badge>
                          ) : (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <Button
                                size="sm"
                                onClick={() =>
                                  downloadPdf(
                                    makeCompletionDoc(item, item.completionCert),
                                    `Completion_${item.completionCert.cert_id}.pdf`
                                  )
                                }
                                className="h-8 rounded-lg bg-[#0f172a] text-white text-[11px] font-bold cursor-pointer"
                              >
                                <Download className="size-3 mr-1" /> PDF
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => printPdfDocument(makeCompletionDoc(item, item.completionCert))}
                                className="h-8 rounded-lg text-[11px] px-2 cursor-pointer"
                                title="Print Certificate"
                              >
                                <Printer className="size-3" />
                              </Button>
                            </div>
                          )}
                        </div>
                      )}

                      {item.skillCert && (
                        <div className="rounded-2xl border border-purple-200 bg-purple-50/40 p-3.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#7c3aed] flex items-center gap-1">
                              <Sparkles className="size-3" /> Skill Achievement Certificate
                            </p>
                            <p className="text-xs font-mono font-bold text-[#7c3aed] truncate mt-0.5">
                              {item.skillCert.cert_id}
                            </p>
                          </div>
                          {item.skillCert.is_revoked ? (
                            <Badge className="bg-rose-50 text-rose-700 border-rose-200 text-[10px]">Revoked</Badge>
                          ) : (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <Button
                                size="sm"
                                onClick={() =>
                                  downloadPdf(
                                    makeSkillDoc(item, item.skillCert),
                                    `Skill_${item.skillCert.cert_id}.pdf`
                                  )
                                }
                                className="h-8 rounded-lg bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-[11px] font-bold cursor-pointer"
                              >
                                <Download className="size-3 mr-1" /> PDF
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => printPdfDocument(makeSkillDoc(item, item.skillCert))}
                                className="h-8 rounded-lg text-[11px] px-2 cursor-pointer"
                                title="Print Certificate"
                              >
                                <Printer className="size-3" />
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Quick Links on Submission */}
                  {item.submission && (item.submission.github_url || item.submission.demo_url || item.submission.figma_url) && (
                    <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-slate-600 pt-1">
                      {item.submission.github_url && item.submission.github_url !== "pending_submission" && (
                        <a href={item.submission.github_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#0f172a] hover:text-[#7c3aed]">
                          <ExternalLink className="size-3" /> GitHub Repo
                        </a>
                      )}
                      {item.submission.demo_url && (
                        <a href={item.submission.demo_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#0f172a] hover:text-[#7c3aed]">
                          <Eye className="size-3" /> Live Demo
                        </a>
                      )}
                      {item.submission.figma_url && (
                        <a href={item.submission.figma_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#0f172a] hover:text-[#7c3aed]">
                          <FileText className="size-3" /> Figma Link
                        </a>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
