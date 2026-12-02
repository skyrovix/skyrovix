import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getAdminProjectManagementDataFn,
  upsertProjectDomainFn,
  upsertProjectChallengeFn,
  archiveProjectChallengeFn,
  startProjectReviewFn,
  evaluateProjectSubmissionFn,
  issueProjectCertificateIndependentFn,
  revokeProjectCertificateFn,
  type ProjectChallengeItem,
  type ProjectDomainItem,
  type ProjectEvalCriterion,
} from "@/lib/projects";
import { getPublicSiteUrl } from "@/lib/constants";
import {
  ProjectCompletionCert,
  ProjectSkillAchievementCert,
  downloadPdf,
  printPdfDocument,
} from "@/components/project-pdf-docs";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  Archive,
  Award,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Edit,
  ExternalLink,
  Figma,
  FileText,
  FolderTree,
  Github,
  Globe,
  Loader2,
  PlayCircle,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Users,
  Video,
} from "lucide-react";

export type ProjectAdminSubTab =
  | "domains"
  | "projects"
  | "enrollments"
  | "submissions"
  | "pending"
  | "approved"
  | "certificates"
  | "reports";

const DEFAULT_CRITERIA_FALLBACK: ProjectEvalCriterion[] = [
  { key: "functionality", label: "Functionality", max: 30 },
  { key: "code_quality", label: "Code Quality", max: 20 },
  { key: "ui_ux_design", label: "UI/UX Design", max: 15 },
  { key: "problem_solving", label: "Problem Solving", max: 15 },
  { key: "documentation", label: "Documentation", max: 10 },
  { key: "deployment", label: "Deployment", max: 10 },
];

const STATUS_STYLE: Record<string, string> = {
  not_started: "bg-slate-100 text-slate-700 border-slate-200",
  in_progress: "bg-sky-50 text-sky-700 border-sky-200",
  submitted: "bg-indigo-50 text-indigo-700 border-indigo-200",
  under_review: "bg-purple-50 text-purple-700 border-purple-200",
  revision_required: "bg-amber-50 text-amber-800 border-amber-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
  pending: "bg-slate-100 text-slate-700 border-slate-200",
};

export function ProjectManagementSection({ initialTab = "pending" }: { initialTab?: ProjectAdminSubTab }) {
  const qc = useQueryClient();
  const [subTab, setSubTab] = useState<ProjectAdminSubTab>(initialTab);
  const [search, setSearch] = useState("");
  const [domainFilter, setDomainFilter] = useState("all");

  useEffect(() => {
    setSubTab(initialTab);
  }, [initialTab]);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["admin-project-management"],
    queryFn: async () => await getAdminProjectManagementDataFn(),
  });

  const domains: ProjectDomainItem[] = (data?.domains as ProjectDomainItem[]) || [];
  const projects: ProjectChallengeItem[] = (data?.projects as ProjectChallengeItem[]) || [];
  const enrollments: any[] = data?.enrollments || [];
  const submissions: any[] = data?.submissions || [];
  const certificates: any[] = data?.certificates || [];
  const notifications: any[] = data?.notifications || [];

  // ─── Domain Modal State ───
  const [domainDialogOpen, setDomainDialogOpen] = useState(false);
  const [domForm, setDomForm] = useState({
    id: "",
    slug: "",
    name: "",
    description: "",
    displayOrder: 18,
    isActive: true,
  });
  const [savingDomain, setSavingDomain] = useState(false);

  // ─── Project Challenge Modal State ───
  const [projectDialogOpen, setProjectDialogOpen] = useState(false);
  const [projForm, setProjForm] = useState({
    id: "",
    projectId: "",
    domainSlug: "fullstack",
    title: "",
    difficulty: "intermediate" as "beginner" | "intermediate" | "advanced" | "expert",
    estimatedDuration: "3 Weeks",
    summary: "",
    problemStatement: "",
    objectivesText: "",
    requiredFeaturesText: "",
    optionalFeaturesText: "",
    technicalReqText: "",
    guidelinesText: "",
    submissionReqText: "",
    technologiesText: "",
    passingScore: 70,
    skillAssessmentMinScore: 80,
    isPublished: true,
    criteria: DEFAULT_CRITERIA_FALLBACK,
  });
  const [savingProject, setSavingProject] = useState(false);

  // ─── Evaluation Modal State ───
  const [evalSub, setEvalSub] = useState<any | null>(null);
  const [evalScores, setEvalScores] = useState<Record<string, number>>({});
  const [evalDecision, setEvalDecision] = useState<"approved" | "revision_required" | "rejected">("approved");
  const [evalFeedback, setEvalFeedback] = useState("");
  const [issueCompletionCert, setIssueCompletionCert] = useState(true);
  const [issueSkillCert, setIssueSkillCert] = useState(false);
  const [skillAssessmentPassed, setSkillAssessmentPassed] = useState(false);
  const [skillAssessmentScore, setSkillAssessmentScore] = useState(85);
  const [evaluatedSkillsText, setEvaluatedSkillsText] = useState("");
  const [achievementLevel, setAchievementLevel] = useState("Proficient");
  const [submittingEval, setSubmittingEval] = useState(false);

  // ─── Independent Cert Modal & Revoke Modal ───
  const [skillCertSub, setSkillCertSub] = useState<any | null>(null);
  const [skillCertScore, setSkillCertScore] = useState(85);
  const [skillCertSkillsText, setSkillCertSkillsText] = useState("");
  const [skillCertLevel, setSkillCertLevel] = useState("Distinguished");
  const [issuingCert, setIssuingCert] = useState(false);

  const [revokingCert, setRevokingCert] = useState<any | null>(null);
  const [revokeReason, setRevokeReason] = useState("");

  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: ["admin-project-management"] });
    qc.invalidateQueries({ queryKey: ["project-catalog"] });
  };

  // Filtered Views
  const q = search.toLowerCase().trim();
  const filteredProjects = useMemo(
    () =>
      projects.filter((p) => {
        const matchDom = domainFilter === "all" || p.domain_slug === domainFilter;
        const matchQ =
          !q ||
          p.title.toLowerCase().includes(q) ||
          p.project_id.toLowerCase().includes(q) ||
          p.domain_name.toLowerCase().includes(q);
        return matchDom && matchQ;
      }),
    [projects, domainFilter, q]
  );

  const filteredEnrollments = useMemo(
    () =>
      enrollments.filter((e) => {
        const matchDom = domainFilter === "all" || e.domain_slug === domainFilter;
        const matchQ =
          !q ||
          String(e.student_name || "").toLowerCase().includes(q) ||
          String(e.student_email || "").toLowerCase().includes(q) ||
          String(e.project_title || "").toLowerCase().includes(q);
        return matchDom && matchQ;
      }),
    [enrollments, domainFilter, q]
  );

  const filteredSubmissions = useMemo(
    () =>
      submissions.filter((s) => {
        if (s.github_url === "pending_submission" && !s.demo_url && !s.figma_url) return false;
        const matchDom = domainFilter === "all" || s.domain_slug === domainFilter;
        const matchQ =
          !q ||
          String(s.student_name || "").toLowerCase().includes(q) ||
          String(s.student_email || "").toLowerCase().includes(q) ||
          String(s.project_title || s.challenge_title || "").toLowerCase().includes(q);
        return matchDom && matchQ;
      }),
    [submissions, domainFilter, q]
  );

  const pendingSubmissions = useMemo(
    () =>
      filteredSubmissions.filter((s) =>
        ["submitted", "under_review", "revision_required", "pending"].includes(String(s.status).toLowerCase())
      ),
    [filteredSubmissions]
  );

  const approvedSubmissions = useMemo(
    () => filteredSubmissions.filter((s) => String(s.status).toLowerCase() === "approved"),
    [filteredSubmissions]
  );

  const openNewDomain = () => {
    setDomForm({ id: "", slug: "", name: "", description: "", displayOrder: domains.length + 1, isActive: true });
    setDomainDialogOpen(true);
  };

  const openEditDomain = (d: ProjectDomainItem) => {
    setDomForm({
      id: d.id,
      slug: d.slug,
      name: d.name,
      description: d.description || "",
      displayOrder: Number(d.display_order || 1),
      isActive: Boolean(d.is_active),
    });
    setDomainDialogOpen(true);
  };

  const handleSaveDomain = async () => {
    setSavingDomain(true);
    try {
      await upsertProjectDomainFn({
        data: {
          id: domForm.id || undefined,
          slug: domForm.slug,
          name: domForm.name,
          description: domForm.description,
          displayOrder: domForm.displayOrder,
          isActive: domForm.isActive,
        },
      });
      toast.success(domForm.id ? "Domain updated" : "Domain created");
      setDomainDialogOpen(false);
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save domain");
    } finally {
      setSavingDomain(false);
    }
  };

  const openNewProject = () => {
    setProjForm({
      id: "",
      projectId: "",
      domainSlug: domains[0]?.slug || "fullstack",
      title: "",
      difficulty: "intermediate",
      estimatedDuration: "3 Weeks",
      summary: "",
      problemStatement: "",
      objectivesText: "Solve the real-world problem end-to-end\nWrite clean, tested, secure code",
      requiredFeaturesText: "Core workflow & authentication\nValidation & clean UI",
      optionalFeaturesText: "Automated tests\nExportable reports",
      technicalReqText: "Modular architecture\nDatabase indexes & error handling",
      guidelinesText: "Provide clear README setup instructions\nInclude public demo or portfolio link",
      submissionReqText: "GitHub Repository / Figma URL\nLive Demo URL\nDocumentation PDF",
      technologiesText: "React, TypeScript, Node.js, MySQL",
      passingScore: 70,
      skillAssessmentMinScore: 80,
      isPublished: true,
      criteria: DEFAULT_CRITERIA_FALLBACK.map((c) => ({ ...c })),
    });
    setProjectDialogOpen(true);
  };

  const openEditProject = (p: ProjectChallengeItem) => {
    setProjForm({
      id: p.id,
      projectId: p.project_id,
      domainSlug: p.domain_slug || "fullstack",
      title: p.title,
      difficulty: (p.difficulty as any) || "intermediate",
      estimatedDuration: p.estimated_duration || "3 Weeks",
      summary: p.summary || p.business_background || "",
      problemStatement: p.problem_statement || "",
      objectivesText: (p.objectives || []).join("\n"),
      requiredFeaturesText: (p.required_features || []).join("\n"),
      optionalFeaturesText: (p.optional_features || []).join("\n"),
      technicalReqText: (p.technical_requirements || []).join("\n"),
      guidelinesText: (p.guidelines || []).join("\n"),
      submissionReqText: (p.submission_requirements || []).join("\n"),
      technologiesText: (p.technologies || []).join(", "),
      passingScore: p.passing_score || 70,
      skillAssessmentMinScore: p.skill_assessment_min_score || 80,
      isPublished: Boolean(p.is_published),
      criteria:
        p.evaluation_criteria?.length > 0
          ? p.evaluation_criteria.map((c) => ({ ...c }))
          : DEFAULT_CRITERIA_FALLBACK.map((c) => ({ ...c })),
    });
    setProjectDialogOpen(true);
  };

  const handleSaveProject = async () => {
    const splitLines = (s: string) =>
      s
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean);
    const totalWeight = projForm.criteria.reduce((acc, c) => acc + Number(c.max || 0), 0);
    if (totalWeight !== 100) {
      return toast.error(`Evaluation criteria weights must equal 100 marks (currently ${totalWeight}).`);
    }

    setSavingProject(true);
    try {
      await upsertProjectChallengeFn({
        data: {
          id: projForm.id || undefined,
          projectId: projForm.projectId || undefined,
          domainSlug: projForm.domainSlug,
          title: projForm.title,
          difficulty: projForm.difficulty,
          estimatedDuration: projForm.estimatedDuration,
          summary: projForm.summary,
          problemStatement: projForm.problemStatement,
          objectives: splitLines(projForm.objectivesText),
          requiredFeatures: splitLines(projForm.requiredFeaturesText),
          optionalFeatures: splitLines(projForm.optionalFeaturesText),
          technicalRequirements: splitLines(projForm.technicalReqText),
          guidelines: splitLines(projForm.guidelinesText),
          submissionRequirements: splitLines(projForm.submissionReqText),
          technologies: projForm.technologiesText
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          evaluationCriteria: projForm.criteria,
          passingScore: Number(projForm.passingScore || 70),
          skillAssessmentMinScore: Number(projForm.skillAssessmentMinScore || 80),
          isPublished: projForm.isPublished,
        },
      });
      toast.success(projForm.id ? "Project challenge updated" : "Project challenge created");
      setProjectDialogOpen(false);
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save project");
    } finally {
      setSavingProject(false);
    }
  };

  const openEvaluateModal = (sub: any) => {
    const criteria: ProjectEvalCriterion[] =
      sub.evaluation_criteria?.length > 0 ? sub.evaluation_criteria : DEFAULT_CRITERIA_FALLBACK;
    const initScores: Record<string, number> = {};
    for (const c of criteria) {
      const existingScore = (sub.scores || []).find((sc: any) => sc.criteria_key === c.key);
      initScores[c.key] = existingScore ? Number(existingScore.awarded_marks) : Math.round(c.max * 0.8);
    }
    setEvalScores(initScores);
    setEvalDecision("approved");
    setEvalFeedback(sub.evaluation?.feedback || "");
    setIssueCompletionCert(true);
    setIssueSkillCert(false);
    setSkillAssessmentPassed(Boolean(sub.evaluation?.skill_assessment_passed));
    setSkillAssessmentScore(Number(sub.evaluation?.skill_assessment_score || 85));
    setEvaluatedSkillsText(
      (sub.evaluation?.evaluated_skills?.length > 0
        ? sub.evaluation.evaluated_skills
        : sub.technologies_used || []
      ).join(", ")
    );
    setAchievementLevel(sub.evaluation?.achievement_level || "Proficient");
    setEvalSub(sub);
  };

  const currentCriteriaList: ProjectEvalCriterion[] =
    evalSub?.evaluation_criteria?.length > 0 ? evalSub.evaluation_criteria : DEFAULT_CRITERIA_FALLBACK;
  const currentTotalMarks = currentCriteriaList.reduce(
    (sum, c) => sum + Number(evalScores[c.key] ?? 0),
    0
  );

  const handleSubmitEvaluation = async () => {
    if (!evalSub) return;
    if (!evalFeedback.trim()) return toast.warning("Please enter evaluation feedback.");
    const evaluatedSkills = evaluatedSkillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    setSubmittingEval(true);
    try {
      const res = await evaluateProjectSubmissionFn({
        data: {
          submissionId: evalSub.id,
          decision: evalDecision,
          criteriaScores: currentCriteriaList.map((c) => ({
            key: c.key,
            label: c.label,
            max: c.max,
            awarded: Number(evalScores[c.key] ?? 0),
          })),
          feedback: evalFeedback,
          issueCompletionCertificate: evalDecision === "approved" && issueCompletionCert,
          issueSkillCertificate: evalDecision === "approved" && issueSkillCert,
          skillAssessmentPassed: evalDecision === "approved" && skillAssessmentPassed,
          skillAssessmentScore: Number(skillAssessmentScore),
          evaluatedSkills,
          achievementLevel,
        },
      });
      toast.success(
        `Saved ${evalDecision.replace("_", " ")} (${res.totalScore}/100). Issued: ${
          res.issuedCertificates?.length
            ? res.issuedCertificates.map((c: any) => c.certId).join(", ")
            : "None"
        }`
      );
      setEvalSub(null);
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save evaluation");
    } finally {
      setSubmittingEval(false);
    }
  };

  const handleStartReview = async (submissionId: string) => {
    try {
      await startProjectReviewFn({ data: { submissionId } });
      toast.success("Submission marked Under Review. Student notified.");
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Could not start review");
    }
  };

  const handleIssueCompletionIndependent = async (sub: any) => {
    try {
      const res = await issueProjectCertificateIndependentFn({
        data: { submissionId: sub.id, certificateType: "project_completion" },
      });
      toast.success(`Issued Completion Certificate: ${res.certificate.cert_id}`);
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Could not issue completion certificate");
    }
  };

  const handleIssueSkillIndependent = async () => {
    if (!skillCertSub) return;
    const skills = skillCertSkillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    setIssuingCert(true);
    try {
      const res = await issueProjectCertificateIndependentFn({
        data: {
          submissionId: skillCertSub.id,
          certificateType: "skill_achievement",
          evaluatedSkills: skills,
          achievementLevel: skillCertLevel,
          skillAssessmentScore: Number(skillCertScore),
        },
      });
      toast.success(`Issued Skill Achievement Certificate: ${res.certificate.cert_id}`);
      setSkillCertSub(null);
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Could not issue skill certificate");
    } finally {
      setIssuingCert(false);
    }
  };

  const handleConfirmRevoke = async () => {
    if (!revokingCert) return;
    try {
      await revokeProjectCertificateFn({
        data: { certId: revokingCert.cert_id, reason: revokeReason || "Revoked by administrator" },
      });
      toast.success(`Certificate ${revokingCert.cert_id} revoked.`);
      setRevokingCert(null);
      setRevokeReason("");
      refreshAll();
    } catch (err: any) {
      toast.error(err?.message || "Failed to revoke certificate");
    }
  };

  const makeCertPdf = (cert: any) => {
    const verifyUrl = `${getPublicSiteUrl()}/verify-certificate?cert=${cert.cert_id}`;
    if (cert.certificate_type === "skill_achievement") {
      return (
        <ProjectSkillAchievementCert
          participantName={cert.participant_name}
          projectTitle={cert.project_title}
          domain={cert.industry}
          evaluatedSkills={cert.evaluated_skills || []}
          achievementLevel={cert.achievement_level || "Proficient"}
          evaluationScore={Number(cert.final_score)}
          certId={cert.cert_id}
          issueDate={cert.issued_at || cert.completion_date}
          evaluationUrl={verifyUrl}
        />
      );
    }
    return (
      <ProjectCompletionCert
        participantName={cert.participant_name}
        projectId={cert.project_id}
        projectTitle={cert.project_title}
        industry={cert.industry}
        difficulty={cert.difficulty || "intermediate"}
        technologies={cert.technologies || []}
        finalScore={Number(cert.final_score)}
        certId={cert.cert_id}
        completionDate={cert.completion_date || cert.issued_at}
        evaluationUrl={verifyUrl}
      />
    );
  };

  const SUB_TABS: Array<{ id: ProjectAdminSubTab; label: string; count?: number }> = [
    { id: "domains", label: "1. Manage Domains", count: domains.length },
    { id: "projects", label: "2. Manage Projects", count: projects.length },
    { id: "enrollments", label: "3. Project Enrollments", count: enrollments.length },
    { id: "submissions", label: "4. Project Submissions", count: filteredSubmissions.length },
    { id: "pending", label: "5. Pending Reviews", count: pendingSubmissions.length },
    { id: "approved", label: "6. Approved Projects", count: approvedSubmissions.length },
    { id: "certificates", label: "7. Certificate Management", count: certificates.length },
    { id: "reports", label: "8. Evaluation Reports" },
  ];

  // Report stats
  const reportStats = useMemo(() => {
    const scored = filteredSubmissions.filter((s) => s.final_score !== null && s.final_score !== undefined);
    const avgScore =
      scored.length > 0
        ? Math.round((scored.reduce((a, b) => a + Number(b.final_score || 0), 0) / scored.length) * 10) / 10
        : 0;
    const completionCount = certificates.filter((c) => c.certificate_type !== "skill_achievement" && !c.is_revoked).length;
    const skillCount = certificates.filter((c) => c.certificate_type === "skill_achievement" && !c.is_revoked).length;
    const revokedCount = certificates.filter((c) => c.is_revoked).length;
    return {
      avgScore,
      completionCount,
      skillCount,
      revokedCount,
      revisionCount: filteredSubmissions.filter((s) => s.status === "revision_required").length,
      rejectedCount: filteredSubmissions.filter((s) => s.status === "rejected").length,
    };
  }, [filteredSubmissions, certificates]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-border bg-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-purple-600">
            PROJECT MANAGEMENT SUITE
          </span>
          <h2 className="text-xl font-extrabold mt-0.5">
            Project Challenges, 100-Mark Review & Dual Certification
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            {notifications.length > 0
              ? `Latest alert: ${notifications[0].title} — ${notifications[0].message}`
              : "Manage 17 domains, project specifications, student enrollments, rubric grading, and independent certificates."}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={() => refetch()} className="rounded-xl text-xs cursor-pointer">
            <RefreshCw className="size-3.5 mr-1" /> Refresh
          </Button>
          <Button size="sm" onClick={openNewProject} className="rounded-xl text-xs bg-[#0f172a] text-white cursor-pointer">
            <Plus className="size-3.5 mr-1" /> New Project
          </Button>
        </div>
      </div>

      {/* 8 Sub-Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-card border border-border rounded-2xl p-2">
        {SUB_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              subTab === t.id
                ? "bg-[#0f172a] text-white shadow-xs"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
          >
            <span>{t.label}</span>
            {typeof t.count === "number" && (
              <span className={`px-1.5 py-0.2 rounded-md text-[10px] ${subTab === t.id ? "bg-white/20" : "bg-muted"}`}>
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Search & Domain Filter Bar */}
      {subTab !== "reports" && (
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name, email, project title, domain, or certificate ID..."
              className="pl-9 rounded-xl h-10 text-xs"
            />
          </div>
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="h-10 rounded-xl border border-border bg-card px-3 text-xs font-semibold"
          >
            <option value="all">All Domains ({domains.length})</option>
            {domains.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {isLoading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="size-7 animate-spin text-purple-600" />
        </div>
      ) : (
        <>
          {/* 1. MANAGE DOMAINS */}
          {subTab === "domains" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <p className="text-xs font-bold text-muted-foreground">{domains.length} Configured Domains</p>
                <Button size="sm" onClick={openNewDomain} className="rounded-xl text-xs cursor-pointer">
                  <Plus className="size-3.5 mr-1" /> Add Domain
                </Button>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {domains.map((d) => (
                  <Card key={d.id} className="rounded-2xl">
                    <CardContent className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-mono text-muted-foreground">#{d.display_order} • {d.slug}</span>
                          <h3 className="font-extrabold text-sm">{d.name}</h3>
                        </div>
                        <Badge variant={d.is_active ? "default" : "secondary"} className="text-[10px]">
                          {d.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">{d.description}</p>
                      <div className="flex items-center justify-between pt-2 border-t border-border/50">
                        <span className="text-[11px] font-bold text-purple-600">
                          {projects.filter((p) => p.domain_slug === d.slug && !p.is_archived).length} active projects
                        </span>
                        <Button size="sm" variant="outline" onClick={() => openEditDomain(d)} className="h-7 text-xs rounded-lg cursor-pointer">
                          <Edit className="size-3 mr-1" /> Edit
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* 2. MANAGE PROJECTS */}
          {subTab === "projects" && (
            <div className="space-y-3">
              {filteredProjects.map((p) => (
                <Card key={p.id} className="rounded-2xl">
                  <CardContent className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge className="text-[10px] bg-purple-50 text-purple-700 border-purple-200">{p.domain_name}</Badge>
                        <Badge variant="outline" className="text-[10px] capitalize">{p.difficulty}</Badge>
                        <Badge variant={p.is_archived ? "destructive" : p.is_published ? "default" : "secondary"} className="text-[10px]">
                          {p.is_archived ? "Archived" : p.is_published ? "Published" : "Draft"}
                        </Badge>
                        <span className="text-[10px] font-mono text-muted-foreground">{p.project_id}</span>
                      </div>
                      <h4 className="font-extrabold text-sm">{p.title}</h4>
                      <p className="text-[11px] text-muted-foreground">
                        Pass: {p.passing_score}/100 • Skill Min: {p.skill_assessment_min_score}/100 • Duration: {p.estimated_duration}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button size="sm" variant="outline" onClick={() => openEditProject(p)} className="rounded-xl text-xs cursor-pointer">
                        <Edit className="size-3.5 mr-1" /> Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          await archiveProjectChallengeFn({ data: { projectId: p.id, archive: !p.is_archived } });
                          toast.success(p.is_archived ? "Project restored" : "Project archived");
                          refreshAll();
                        }}
                        className="rounded-xl text-xs cursor-pointer"
                      >
                        {p.is_archived ? <RotateCcw className="size-3.5 mr-1" /> : <Archive className="size-3.5 mr-1" />}
                        {p.is_archived ? "Restore" : "Archive"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* 3. PROJECT ENROLLMENTS */}
          {subTab === "enrollments" && (
            <Card className="rounded-2xl overflow-hidden">
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-muted/50 border-b border-border text-[11px] uppercase text-muted-foreground">
                    <tr>
                      <th className="p-3">Student</th>
                      <th className="p-3">Project</th>
                      <th className="p-3">Domain</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Progress</th>
                      <th className="p-3">Enrolled</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {filteredEnrollments.map((e: any) => (
                      <tr key={e.id} className="hover:bg-muted/20">
                        <td className="p-3">
                          <p className="font-bold">{e.student_name}</p>
                          <p className="text-[10px] text-muted-foreground">{e.student_email}</p>
                        </td>
                        <td className="p-3 font-semibold">{e.project_title}</td>
                        <td className="p-3">{e.domain_name || e.domain_slug}</td>
                        <td className="p-3">
                          <Badge variant="outline" className={`capitalize text-[10px] ${STATUS_STYLE[e.status] || ""}`}>
                            {String(e.status).replace(/_/g, " ")}
                          </Badge>
                        </td>
                        <td className="p-3 font-bold">{e.progress_percent}%</td>
                        <td className="p-3 text-muted-foreground">{new Date(e.enrolled_at).toLocaleDateString("en-IN")}</td>
                      </tr>
                    ))}
                    {filteredEnrollments.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-muted-foreground">No project enrollments found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}

          {/* 4, 5, 6: SUBMISSIONS / PENDING REVIEWS / APPROVED PROJECTS */}
          {(subTab === "submissions" || subTab === "pending" || subTab === "approved") && (() => {
            const list =
              subTab === "pending"
                ? pendingSubmissions
                : subTab === "approved"
                ? approvedSubmissions
                : filteredSubmissions;

            return list.length === 0 ? (
              <Card className="rounded-2xl">
                <CardContent className="py-14 text-center text-xs text-muted-foreground">
                  No matching submissions in this queue.
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {list.map((sub: any) => (
                  <Card key={sub.id} className="rounded-2xl">
                    <CardContent className="p-5 space-y-4">
                      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge className="text-[10px] bg-purple-50 text-purple-700 border-purple-200">
                              {sub.domain_name || sub.industry}
                            </Badge>
                            <Badge variant="outline" className={`capitalize text-[10px] ${STATUS_STYLE[sub.status] || ""}`}>
                              {String(sub.status).replace(/_/g, " ")}
                            </Badge>
                            {sub.revision_count > 0 && (
                              <Badge variant="outline" className="text-[10px]">Revision #{sub.revision_count}</Badge>
                            )}
                            {sub.final_score !== null && sub.final_score !== undefined && (
                              <Badge className="text-[10px] bg-[#0f172a] text-white">Score: {sub.final_score}/100</Badge>
                            )}
                          </div>
                          <h4 className="font-extrabold text-sm">
                            {sub.project_title || sub.challenge_title}
                          </h4>
                          <p className="text-xs text-muted-foreground">
                            Student: <strong className="text-foreground">{sub.student_name}</strong> ({sub.student_email}) • Challenge:{" "}
                            {sub.challenge_title}
                          </p>
                          {sub.project_description && (
                            <p className="text-xs text-slate-600 line-clamp-2 pt-1">{sub.project_description}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {sub.status === "submitted" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleStartReview(sub.id)}
                              className="rounded-xl text-xs cursor-pointer"
                            >
                              <PlayCircle className="size-3.5 mr-1 text-purple-600" /> Start Review
                            </Button>
                          )}
                          <Button
                            size="sm"
                            onClick={() => openEvaluateModal(sub)}
                            className="rounded-xl text-xs bg-[#0f172a] hover:bg-purple-700 text-white cursor-pointer"
                          >
                            <ClipboardCheck className="size-3.5 mr-1" />
                            {sub.evaluation ? "Update Evaluation" : "Evaluate (100 Marks)"}
                          </Button>
                          {sub.status === "approved" && !sub.completionCert && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleIssueCompletionIndependent(sub)}
                              className="rounded-xl text-xs cursor-pointer"
                            >
                              <Award className="size-3.5 mr-1" /> Issue Completion Cert
                            </Button>
                          )}
                          {sub.status === "approved" && !sub.skillCert && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSkillCertSub(sub);
                                setSkillCertScore(Number(sub.evaluation?.skill_assessment_score || sub.final_score || 85));
                                setSkillCertSkillsText((sub.technologies_used || []).join(", "));
                                setSkillCertLevel("Distinguished");
                              }}
                              className="rounded-xl text-xs border-purple-300 text-purple-700 cursor-pointer"
                            >
                              <Sparkles className="size-3.5 mr-1" /> Issue Skill Cert
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Links & Attached Files */}
                      <div className="flex flex-wrap gap-3 text-xs font-semibold pt-2 border-t border-border/50">
                        {sub.github_url && sub.github_url !== "pending_submission" && (
                          <a href={sub.github_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-slate-800 hover:text-purple-700">
                            <Github className="size-3.5" /> GitHub Repo <ExternalLink className="size-3" />
                          </a>
                        )}
                        {sub.demo_url && (
                          <a href={sub.demo_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-purple-700 hover:underline">
                            <Globe className="size-3.5" /> Live URL <ExternalLink className="size-3" />
                          </a>
                        )}
                        {sub.figma_url && (
                          <a href={sub.figma_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-pink-600 hover:underline">
                            <Figma className="size-3.5" /> Figma <ExternalLink className="size-3" />
                          </a>
                        )}
                        {sub.portfolio_url && (
                          <a href={sub.portfolio_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-600 hover:underline">
                            <ExternalLink className="size-3.5" /> Portfolio
                          </a>
                        )}
                        {sub.doc_url && (
                          <a href={sub.doc_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-emerald-700 hover:underline">
                            <FileText className="size-3.5" /> Documentation
                          </a>
                        )}
                        {sub.video_url && (
                          <a href={sub.video_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-amber-700 hover:underline">
                            <Video className="size-3.5" /> Demo Video
                          </a>
                        )}
                        {(sub.files || []).map((f: any) => (
                          <a key={f.id} href={f.file_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-slate-600 hover:underline">
                            <Download className="size-3" /> {f.file_name}
                          </a>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            );
          })()}

          {/* 7. CERTIFICATE MANAGEMENT */}
          {subTab === "certificates" && (
            <div className="space-y-3">
              {certificates
                .filter(
                  (c) =>
                    !q ||
                    c.cert_id.toLowerCase().includes(q) ||
                    c.participant_name.toLowerCase().includes(q) ||
                    c.project_title.toLowerCase().includes(q)
                )
                .map((c: any) => (
                  <Card key={c.id} className="rounded-2xl">
                    <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge className={c.certificate_type === "skill_achievement" ? "bg-purple-100 text-purple-800 border-purple-200 text-[10px]" : "bg-slate-900 text-white text-[10px]"}>
                            {c.certificate_type === "skill_achievement" ? "Skill Achievement Cert" : "Project Completion Cert"}
                          </Badge>
                          <Badge variant={c.is_revoked ? "destructive" : "outline"} className="text-[10px]">
                            {c.is_revoked ? "REVOKED" : `Valid • ${c.final_score}/100`}
                          </Badge>
                          <span className="text-[11px] font-mono font-bold text-slate-600">{c.cert_id}</span>
                        </div>
                        <h4 className="font-extrabold text-sm">{c.participant_name} — {c.project_title}</h4>
                        <p className="text-[11px] text-muted-foreground">
                          Domain: {c.industry} • Issued: {new Date(c.issued_at || c.created_at).toLocaleDateString("en-IN")}
                          {c.is_revoked && c.revoked_reason ? ` • Reason: ${c.revoked_reason}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button size="sm" variant="outline" onClick={() => downloadPdf(makeCertPdf(c), `${c.cert_id}.pdf`)} className="rounded-xl text-xs cursor-pointer">
                          <Download className="size-3.5 mr-1" /> PDF
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => printPdfDocument(makeCertPdf(c))} className="rounded-xl text-xs cursor-pointer">
                          <Printer className="size-3.5 mr-1" /> Print
                        </Button>
                        {!c.is_revoked && (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              setRevokingCert(c);
                              setRevokeReason("");
                            }}
                            className="rounded-xl text-xs cursor-pointer"
                          >
                            <ShieldAlert className="size-3.5 mr-1" /> Revoke
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          )}

          {/* 8. EVALUATION REPORTS */}
          {subTab === "reports" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { label: "Total Enrollments", value: enrollments.length },
                  { label: "Total Submissions", value: filteredSubmissions.length },
                  { label: "Pending / Review", value: pendingSubmissions.length },
                  { label: "Avg Score", value: `${reportStats.avgScore}/100` },
                  { label: "Completion Certs", value: reportStats.completionCount },
                  { label: "Skill Certs", value: reportStats.skillCount },
                ].map((m) => (
                  <Card key={m.label} className="rounded-2xl">
                    <CardContent className="p-4">
                      <p className="text-[10px] font-bold uppercase text-muted-foreground">{m.label}</p>
                      <p className="text-xl font-extrabold mt-1">{m.value}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <Card className="rounded-2xl">
                <CardContent className="p-5 space-y-3">
                  <h3 className="font-extrabold text-sm flex items-center gap-2">
                    <BarChart3 className="size-4 text-purple-600" /> Domain Breakdown
                  </h3>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {domains.map((d) => {
                      const domProjs = projects.filter((p) => p.domain_slug === d.slug).length;
                      const domEnr = enrollments.filter((e) => e.domain_slug === d.slug).length;
                      const domApp = approvedSubmissions.filter((s) => s.domain_slug === d.slug).length;
                      return (
                        <div key={d.id} className="rounded-xl border border-border p-3 text-xs flex justify-between items-center">
                          <div>
                            <p className="font-bold">{d.name}</p>
                            <p className="text-[11px] text-muted-foreground">{domProjs} challenges • {domEnr} enrolled</p>
                          </div>
                          <Badge variant="outline" className="text-[10px]">{domApp} approved</Badge>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </>
      )}

      {/* ─── Domain Editor Dialog ─── */}
      <Dialog open={domainDialogOpen} onOpenChange={setDomainDialogOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>{domForm.id ? "Edit Domain" : "Create Project Domain"}</DialogTitle>
            <DialogDescription>Manage domain metadata and display ordering.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs font-bold">Domain Name *</Label>
              <Input value={domForm.name} onChange={(e) => setDomForm({ ...domForm, name: e.target.value })} className="rounded-xl mt-1" />
            </div>
            <div>
              <Label className="text-xs font-bold">Slug *</Label>
              <Input value={domForm.slug} onChange={(e) => setDomForm({ ...domForm, slug: e.target.value })} placeholder="e.g. fullstack" className="rounded-xl mt-1" />
            </div>
            <div>
              <Label className="text-xs font-bold">Description</Label>
              <Textarea rows={2} value={domForm.description} onChange={(e) => setDomForm({ ...domForm, description: e.target.value })} className="rounded-xl mt-1" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-bold">Display Order</Label>
                <Input type="number" value={domForm.displayOrder} onChange={(e) => setDomForm({ ...domForm, displayOrder: Number(e.target.value) })} className="rounded-xl mt-1" />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input type="checkbox" checked={domForm.isActive} onChange={(e) => setDomForm({ ...domForm, isActive: e.target.checked })} />
                  Active Domain
                </label>
              </div>
            </div>
            <Button disabled={savingDomain} onClick={handleSaveDomain} className="w-full rounded-xl cursor-pointer">
              {savingDomain ? <Loader2 className="size-4 animate-spin" /> : "Save Domain"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ─── Project Challenge Editor Dialog ─── */}
      <Dialog open={projectDialogOpen} onOpenChange={setProjectDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>{projForm.id ? "Edit Project Challenge" : "Create Project Challenge"}</DialogTitle>
            <DialogDescription>Configure requirements and customizable 100-mark evaluation rubric.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-xs">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-bold">Title *</Label>
                <Input value={projForm.title} onChange={(e) => setProjForm({ ...projForm, title: e.target.value })} className="rounded-xl mt-1" />
              </div>
              <div>
                <Label className="text-xs font-bold">Project Code</Label>
                <Input value={projForm.projectId} onChange={(e) => setProjForm({ ...projForm, projectId: e.target.value })} placeholder="PRJ-..." className="rounded-xl mt-1" />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs font-bold">Domain</Label>
                <select
                  value={projForm.domainSlug}
                  onChange={(e) => setProjForm({ ...projForm, domainSlug: e.target.value })}
                  className="w-full h-9 rounded-xl border border-border bg-background px-2.5 mt-1"
                >
                  {domains.map((d) => (
                    <option key={d.slug} value={d.slug}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label className="text-xs font-bold">Difficulty</Label>
                <select
                  value={projForm.difficulty}
                  onChange={(e) => setProjForm({ ...projForm, difficulty: e.target.value as any })}
                  className="w-full h-9 rounded-xl border border-border bg-background px-2.5 mt-1"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                  <option value="expert">Expert</option>
                </select>
              </div>
              <div>
                <Label className="text-xs font-bold">Estimated Duration</Label>
                <Input value={projForm.estimatedDuration} onChange={(e) => setProjForm({ ...projForm, estimatedDuration: e.target.value })} className="rounded-xl mt-1" />
              </div>
            </div>

            <div>
              <Label className="text-xs font-bold">Project Overview / Summary *</Label>
              <Textarea rows={2} value={projForm.summary} onChange={(e) => setProjForm({ ...projForm, summary: e.target.value })} className="rounded-xl mt-1" />
            </div>
            <div>
              <Label className="text-xs font-bold">Real-World Problem Statement *</Label>
              <Textarea rows={2} value={projForm.problemStatement} onChange={(e) => setProjForm({ ...projForm, problemStatement: e.target.value })} className="rounded-xl mt-1" />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-bold">Required Features (one per line)</Label>
                <Textarea rows={3} value={projForm.requiredFeaturesText} onChange={(e) => setProjForm({ ...projForm, requiredFeaturesText: e.target.value })} className="rounded-xl mt-1" />
              </div>
              <div>
                <Label className="text-xs font-bold">Optional Features (one per line)</Label>
                <Textarea rows={3} value={projForm.optionalFeaturesText} onChange={(e) => setProjForm({ ...projForm, optionalFeaturesText: e.target.value })} className="rounded-xl mt-1" />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-bold">Technical Requirements (one per line)</Label>
                <Textarea rows={2} value={projForm.technicalReqText} onChange={(e) => setProjForm({ ...projForm, technicalReqText: e.target.value })} className="rounded-xl mt-1" />
              </div>
              <div>
                <Label className="text-xs font-bold">Technologies (comma-separated)</Label>
                <Textarea rows={2} value={projForm.technologiesText} onChange={(e) => setProjForm({ ...projForm, technologiesText: e.target.value })} className="rounded-xl mt-1" />
              </div>
            </div>

            {/* Customizable 100-mark Criteria */}
            <div className="rounded-xl border border-border p-3 space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold">100-Mark Evaluation Criteria Weights</span>
                <span className="font-extrabold">
                  Total: {projForm.criteria.reduce((a, c) => a + Number(c.max || 0), 0)}/100
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {projForm.criteria.map((crit, idx) => (
                  <div key={crit.key} className="flex items-center gap-1.5">
                    <Input
                      value={crit.label}
                      onChange={(e) => {
                        const next = [...projForm.criteria];
                        next[idx] = { ...crit, label: e.target.value };
                        setProjForm({ ...projForm, criteria: next });
                      }}
                      className="h-8 text-xs"
                    />
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      value={crit.max}
                      onChange={(e) => {
                        const next = [...projForm.criteria];
                        next[idx] = { ...crit, max: Number(e.target.value) };
                        setProjForm({ ...projForm, criteria: next });
                      }}
                      className="h-8 w-16 text-xs"
                    />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div>
                  <Label className="text-[11px] font-bold">Completion Passing Score</Label>
                  <Input type="number" value={projForm.passingScore} onChange={(e) => setProjForm({ ...projForm, passingScore: Number(e.target.value) })} className="h-8 mt-1" />
                </div>
                <div>
                  <Label className="text-[11px] font-bold">Skill Cert Min Score</Label>
                  <Input type="number" value={projForm.skillAssessmentMinScore} onChange={(e) => setProjForm({ ...projForm, skillAssessmentMinScore: Number(e.target.value) })} className="h-8 mt-1" />
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 font-bold cursor-pointer">
                    <input type="checkbox" checked={projForm.isPublished} onChange={(e) => setProjForm({ ...projForm, isPublished: e.target.checked })} />
                    Published
                  </label>
                </div>
              </div>
            </div>

            <Button disabled={savingProject} onClick={handleSaveProject} className="w-full rounded-xl cursor-pointer">
              {savingProject ? <Loader2 className="size-4 animate-spin" /> : "Save Project Challenge"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ─── 100-Mark Evaluation & Dual Certificate Gating Modal ─── */}
      <Dialog open={Boolean(evalSub)} onOpenChange={(v) => { if (!v) setEvalSub(null); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>100-Mark Project Evaluation</DialogTitle>
            <DialogDescription>
              {evalSub?.student_name} — {evalSub?.project_title || evalSub?.challenge_title}
            </DialogDescription>
          </DialogHeader>

          {evalSub && (
            <div className="space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 gap-3">
                {currentCriteriaList.map((c) => (
                  <div key={c.key} className="rounded-xl border border-border p-3 space-y-1.5">
                    <div className="flex justify-between font-bold">
                      <span>{c.label}</span>
                      <span>{evalScores[c.key] ?? 0} / {c.max}</span>
                    </div>
                    <Input
                      type="number"
                      min={0}
                      max={c.max}
                      step={0.5}
                      value={evalScores[c.key] ?? 0}
                      onChange={(e) =>
                        setEvalScores({
                          ...evalScores,
                          [c.key]: Math.min(c.max, Math.max(0, Number(e.target.value))),
                        })
                      }
                      className="h-8 rounded-lg"
                    />
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-[#0f172a] text-white p-3.5 flex items-center justify-between">
                <span className="font-bold">Calculated Evaluation Total</span>
                <span className="text-lg font-extrabold">{currentTotalMarks} / 100</span>
              </div>

              <div>
                <Label className="text-xs font-bold">Review Decision</Label>
                <div className="grid grid-cols-3 gap-2 mt-1.5">
                  {[
                    { id: "approved", label: "Approve" },
                    { id: "revision_required", label: "Request Revision" },
                    { id: "rejected", label: "Reject" },
                  ].map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setEvalDecision(d.id as any)}
                      className={`h-9 rounded-xl border text-xs font-bold cursor-pointer ${
                        evalDecision === d.id ? "bg-purple-600 text-white border-purple-600" : "border-border"
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-xs font-bold">Reviewer Feedback *</Label>
                <Textarea
                  rows={3}
                  value={evalFeedback}
                  onChange={(e) => setEvalFeedback(e.target.value)}
                  placeholder="Detailed strengths, bugs spotted, or required revisions..."
                  className="rounded-xl mt-1"
                />
              </div>

              {/* Independent Dual Certificate Controls */}
              {evalDecision === "approved" && (
                <div className="rounded-2xl border border-purple-200 bg-purple-50/40 p-4 space-y-3">
                  <p className="font-extrabold text-[#0f172a]">Independent Dual Certification Eligibility</p>

                  <label className="flex items-center gap-2 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={issueCompletionCert}
                      onChange={(e) => setIssueCompletionCert(e.target.checked)}
                    />
                    Issue Certificate 1: Project Completion Certificate (Pass threshold: {evalSub.passing_score || 70}/100)
                  </label>

                  <div className="border-t border-purple-200 pt-3 space-y-2.5">
                    <label className="flex items-center gap-2 font-bold text-purple-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={skillAssessmentPassed}
                        onChange={(e) => {
                          setSkillAssessmentPassed(e.target.checked);
                          if (!e.target.checked) setIssueSkillCert(false);
                        }}
                      />
                      Technical Skill Assessment Separately Verified (Min: {evalSub.skill_assessment_min_score || 80}/100)
                    </label>

                    {skillAssessmentPassed && (
                      <div className="pl-5 space-y-2.5">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label className="text-[11px] font-bold">Skill Assessment Score (/100)</Label>
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              value={skillAssessmentScore}
                              onChange={(e) => setSkillAssessmentScore(Number(e.target.value))}
                              className="h-8 mt-1 bg-white"
                            />
                          </div>
                          <div>
                            <Label className="text-[11px] font-bold">Achievement Level</Label>
                            <select
                              value={achievementLevel}
                              onChange={(e) => setAchievementLevel(e.target.value)}
                              className="w-full h-8 rounded-lg border border-border bg-white px-2 mt-1"
                            >
                              <option value="Proficient">Proficient</option>
                              <option value="Distinguished">Distinguished</option>
                              <option value="Mastery">Mastery</option>
                            </select>
                          </div>
                        </div>
                        <div>
                          <Label className="text-[11px] font-bold">Verified Technical Skills (comma-separated) *</Label>
                          <Input
                            value={evaluatedSkillsText}
                            onChange={(e) => setEvaluatedSkillsText(e.target.value)}
                            placeholder="React, TypeScript, REST APIs, Security"
                            className="h-8 mt-1 bg-white"
                          />
                        </div>
                        <label className="flex items-center gap-2 font-bold text-purple-900 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={issueSkillCert}
                            onChange={(e) => setIssueSkillCert(e.target.checked)}
                          />
                          Issue Certificate 2: Skill Achievement Certificate
                        </label>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <Button disabled={submittingEval} onClick={handleSubmitEvaluation} className="w-full h-10 rounded-xl bg-[#0f172a] text-white font-bold cursor-pointer">
                {submittingEval ? <Loader2 className="size-4 animate-spin" /> : "Save Evaluation & Update Certificates"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ─── Independent Skill Certificate Modal ─── */}
      <Dialog open={Boolean(skillCertSub)} onOpenChange={(v) => { if (!v) setSkillCertSub(null); }}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Issue Skill Achievement Certificate</DialogTitle>
            <DialogDescription>
              Verify independent technical skill assessment before issuing Certificate 2.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs">
            <div>
              <Label className="text-xs font-bold">Skill Assessment Score (/100)</Label>
              <Input type="number" min={0} max={100} value={skillCertScore} onChange={(e) => setSkillCertScore(Number(e.target.value))} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs font-bold">Achievement Level</Label>
              <select value={skillCertLevel} onChange={(e) => setSkillCertLevel(e.target.value)} className="w-full h-9 rounded-xl border border-border px-3 mt-1">
                <option value="Proficient">Proficient</option>
                <option value="Distinguished">Distinguished</option>
                <option value="Mastery">Mastery</option>
              </select>
            </div>
            <div>
              <Label className="text-xs font-bold">Evaluated Technical Skills *</Label>
              <Input value={skillCertSkillsText} onChange={(e) => setSkillCertSkillsText(e.target.value)} placeholder="React, Node.js, MySQL" className="mt-1" />
            </div>
            <Button disabled={issuingCert} onClick={handleIssueSkillIndependent} className="w-full rounded-xl bg-purple-600 text-white cursor-pointer">
              {issuingCert ? <Loader2 className="size-4 animate-spin" /> : "Verify & Issue Skill Certificate"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ─── Revoke Certificate Modal ─── */}
      <Dialog open={Boolean(revokingCert)} onOpenChange={(v) => { if (!v) setRevokingCert(null); }}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-rose-600">Revoke Project Certificate</DialogTitle>
            <DialogDescription>
              Certificate <strong>{revokingCert?.cert_id}</strong> will immediately show as REVOKED on the public verification page.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Label className="text-xs font-bold">Revocation Reason *</Label>
            <Textarea rows={3} value={revokeReason} onChange={(e) => setRevokeReason(e.target.value)} placeholder="Reason for certificate revocation..." />
            <Button variant="destructive" onClick={handleConfirmRevoke} className="w-full rounded-xl cursor-pointer">
              Confirm Certificate Revocation
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
