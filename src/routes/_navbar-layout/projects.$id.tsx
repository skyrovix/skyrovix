import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  getProjectDetailFn,
  enrollInProjectFn,
  type ProjectChallengeItem,
  type ProjectCertificateItem,
} from "@/lib/projects";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ProjectCompletionCert,
  ProjectSkillAchievementCert,
  downloadPdf,
  printPdfDocument,
} from "@/components/project-pdf-docs";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Code,
  Download,
  ExternalLink,
  FileText,
  Layers,
  Loader2,
  Printer,
  Rocket,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { getPublicSiteUrl } from "@/lib/constants";

export const Route = createFileRoute("/_navbar-layout/projects/$id")({
  loader: async ({ params }) => {
    try {
      return await getProjectDetailFn({ data: { id: params.id } });
    } catch {
      return null;
    }
  },
  head: ({ loaderData, params }) => {
    const p = loaderData?.project as ProjectChallengeItem | null | undefined;
    if (loaderData && !p) {
      return {
        meta: [
          { title: "Project Challenge Not Found | Skyrovix" },
          { name: "robots", content: "noindex, nofollow" },
        ],
      };
    }
    const title = p ? `${p.title} — ${p.domain_name} Challenge | Skyrovix` : "Project Challenge Details | Skyrovix";
    const description = p?.summary
      ? `${p.summary} Difficulty: ${p.difficulty}. Est. duration: ${p.estimated_duration}.`
      : "Inspect requirements, problem statement, evaluation criteria, and submit your real-world project for dual SKYROVIX certification.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "robots", content: "index, follow" },
        { property: "og:type", content: "article" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: `https://skyrovix.in/projects/${params.id}` },
        { property: "og:image", content: "https://skyrovix.in/og-default.png" },
        { rel: "canonical", href: `https://skyrovix.in/projects/${params.id}` },
      ],
    };
  },
  component: ProjectDetailPage,
});

const STATUS_DISPLAY: Record<string, { label: string; progress: number; tone: string }> = {
  not_started: { label: "Not Started", progress: 10, tone: "bg-slate-100 text-slate-700 border-slate-200" },
  in_progress: { label: "In Progress", progress: 25, tone: "bg-sky-50 text-sky-700 border-sky-200" },
  submitted: { label: "Submitted", progress: 70, tone: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  under_review: { label: "Under Review", progress: 85, tone: "bg-purple-50 text-purple-700 border-purple-200" },
  revision_required: { label: "Revision Required", progress: 60, tone: "bg-amber-50 text-amber-800 border-amber-200" },
  approved: { label: "Approved", progress: 100, tone: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  rejected: { label: "Rejected", progress: 40, tone: "bg-rose-50 text-rose-700 border-rose-200" },
};

function ProjectDetailPage() {
  const { id } = Route.useParams();
  const loaderData = Route.useLoaderData();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState("overview");

  const { data, isLoading } = useQuery({
    queryKey: ["project-detail", id, user?.id || "guest"],
    queryFn: async () => await getProjectDetailFn({ data: { id } }),
    initialData: !user && loaderData ? loaderData : undefined,
    placeholderData: loaderData ?? undefined,
  });

  const project: ProjectChallengeItem | null = (data?.project as ProjectChallengeItem) || null;
  const enrollment: any = data?.enrollment || null;
  const submission: any = data?.submission || null;
  const files: any[] = data?.files || [];
  const history: any[] = data?.history || [];
  const evaluation: any = data?.evaluation || null;
  const evaluationScores: any[] = data?.evaluationScores || [];
  const certificates: ProjectCertificateItem[] = (data?.certificates as ProjectCertificateItem[]) || [];

  const completionCert = certificates.find((c) => c.certificate_type !== "skill_achievement") || null;
  const skillCert = certificates.find((c) => c.certificate_type === "skill_achievement") || null;

  const enrollMutation = useMutation({
    mutationFn: async () => await enrollInProjectFn({ data: { projectId: project!.id } }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["project-detail", id] });
      qc.invalidateQueries({ queryKey: ["project-catalog"] });
      qc.invalidateQueries({ queryKey: ["my-projects-dashboard"] });
      toast.success(
        res?.alreadyEnrolled
          ? "Project already in My Projects."
          : "Enrolled! Project added to My Projects."
      );
    },
    onError: (err: any) => toast.error(err?.message || "Could not enroll in project"),
  });

  const handleStartProject = () => {
    if (!user) {
      toast.info("Please sign in to start this project.");
      navigate({ to: "/auth", search: { redirect: `/projects/${id}` } });
      return;
    }
    enrollMutation.mutate();
  };

  const renderCompletionDoc = (cert: ProjectCertificateItem) => {
    const verifyUrl = `${getPublicSiteUrl()}/verify-certificate?cert=${cert.cert_id}`;
    return (
      <ProjectCompletionCert
        participantName={cert.participant_name}
        projectId={project!.project_id}
        projectTitle={cert.project_title}
        industry={cert.industry}
        difficulty={cert.difficulty || project!.difficulty}
        technologies={cert.technologies || project!.technologies}
        finalScore={Number(cert.final_score)}
        certId={cert.cert_id}
        completionDate={cert.completion_date || cert.issued_at}
        evaluationUrl={verifyUrl}
      />
    );
  };

  const renderSkillDoc = (cert: ProjectCertificateItem) => {
    const verifyUrl = `${getPublicSiteUrl()}/verify-certificate?cert=${cert.cert_id}`;
    return (
      <ProjectSkillAchievementCert
        participantName={cert.participant_name}
        projectTitle={cert.project_title}
        domain={cert.industry}
        evaluatedSkills={cert.evaluated_skills || project!.technologies}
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
      <div className="min-h-[65vh] flex flex-col items-center justify-center gap-3 bg-[#FAF8F5]">
        <Loader2 className="size-8 animate-spin text-[#7c3aed]" />
        <p className="text-sm text-slate-600 font-medium">Loading project specification...</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center gap-3 bg-[#FAF8F5] px-4 text-center">
        <Target className="size-10 text-slate-400" />
        <h2 className="text-lg font-extrabold text-[#0f172a]">Project Challenge Not Found</h2>
        <Link to="/projects" className="text-sm font-bold text-[#7c3aed] hover:underline">
          Back to All Projects
        </Link>
      </div>
    );
  }

  const currentStatus = String(enrollment?.status || submission?.status || "").toLowerCase();
  const statusMeta = currentStatus ? STATUS_DISPLAY[currentStatus] || STATUS_DISPLAY.in_progress : null;
  const totalRubricMarks = project.evaluation_criteria.reduce((sum, c) => sum + Number(c.max || 0), 0);

  return (
    <div className="w-full min-h-screen bg-[#FAF8F5] text-[#0f172a] pb-20">
      {/* ─── Header Card ─── */}
      <div className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#0f172a]"
            >
              <ArrowLeft className="size-3.5" /> Back to Project Challenges
            </Link>
            {user && (
              <Link
                to="/dashboard"
                search={{ tab: "projects" }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7c3aed] hover:underline"
              >
                Open My Projects Dashboard <ArrowRight className="size-3.5" />
              </Link>
            )}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className="rounded-xl bg-purple-50 text-[#7c3aed] border border-purple-200 font-bold text-[11px]">
                  {project.domain_name}
                </Badge>
                <Badge variant="outline" className="rounded-xl capitalize font-bold text-[11px]">
                  {project.difficulty} Level
                </Badge>
                <Badge variant="outline" className="rounded-xl font-semibold text-[11px]">
                  <Clock className="size-3 mr-1 text-[#f95c4b]" /> {project.estimated_duration}
                </Badge>
                <span className="text-[11px] font-mono text-slate-400 font-bold">{project.project_id}</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0f172a] leading-tight">
                {project.title}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{project.summary}</p>
            </div>

            {/* Action Box */}
            <div className="shrink-0 w-full lg:w-72 rounded-2xl border border-slate-200 bg-[#FAF8F5] p-5 space-y-4">
              {statusMeta ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500">Status</span>
                    <Badge variant="outline" className={`rounded-lg font-bold text-[11px] ${statusMeta.tone}`}>
                      {statusMeta.label}
                    </Badge>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-bold text-slate-600">
                      <span>Progress</span>
                      <span>{enrollment?.progress_percent ?? statusMeta.progress}%</span>
                    </div>
                    <Progress value={enrollment?.progress_percent ?? statusMeta.progress} className="h-2" />
                  </div>
                  {currentStatus !== "approved" ? (
                    <Link
                      to="/projects/$id/submit"
                      params={{ id: project.id }}
                      className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-gradient-to-r from-[#f95c4b] to-[#7c3aed] text-white text-xs font-extrabold shadow-sm hover:opacity-95 transition"
                    >
                      <Rocket className="size-4" />
                      {currentStatus === "revision_required"
                        ? "Resubmit Revised Project"
                        : submission
                        ? "Update / Submit Solution"
                        : "Submit Completed Project"}
                    </Link>
                  ) : (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-800 text-center">
                      <CheckCircle2 className="size-4 inline mr-1" /> Approved ({submission?.final_score ?? evaluation?.total_score ?? 0}/100)
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="space-y-1">
                    <p className="text-xs font-extrabold text-[#0f172a]">Ready to build?</p>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Start with your existing account. Track progress & earn up to 2 verified SKYROVIX certificates.
                    </p>
                  </div>
                  <Button
                    type="button"
                    disabled={enrollMutation.isPending}
                    onClick={handleStartProject}
                    className="w-full h-11 rounded-xl bg-[#0f172a] hover:bg-[#7c3aed] text-white font-extrabold text-xs cursor-pointer"
                  >
                    {enrollMutation.isPending ? (
                      <><Loader2 className="size-4 animate-spin mr-1.5" /> Enrolling...</>
                    ) : (
                      <><Rocket className="size-4 mr-1.5" /> Start Project</>
                    )}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ─── Content Tabs ─── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-6">
        {/* Feedback & Dual Certificates Showcase (when evaluated or certified) */}
        {(evaluation || completionCert || skillCert) && (
          <Card className="rounded-3xl border-purple-200 bg-white shadow-sm overflow-hidden">
            <CardContent className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#7c3aed]">
                    Expert Evaluation & Credentials
                  </span>
                  <h2 className="text-lg font-extrabold text-[#0f172a]">
                    {evaluation ? `Score: ${evaluation.total_score}/100` : "Issued Project Credentials"}
                  </h2>
                </div>
                {evaluation?.evaluator_name && (
                  <span className="text-xs font-semibold text-slate-500">
                    Reviewed by: <strong className="text-[#0f172a]">{evaluation.evaluator_name}</strong>
                  </span>
                )}
              </div>

              {evaluation?.feedback && (
                <div className="rounded-2xl border border-slate-200 bg-[#FAF8F5] p-4 text-xs text-slate-700 leading-relaxed">
                  <strong className="text-[#0f172a] block mb-1">Reviewer Feedback:</strong>
                  {evaluation.feedback}
                </div>
              )}

              {evaluationScores.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {evaluationScores.map((sc: any) => (
                    <div key={sc.id} className="rounded-xl border border-slate-200 p-2.5 text-center bg-white">
                      <p className="text-[10px] font-bold text-slate-500 truncate">{sc.criteria_label}</p>
                      <p className="text-sm font-extrabold text-[#0f172a] mt-0.5">
                        {sc.awarded_marks}<span className="text-slate-400 font-semibold">/{sc.max_marks}</span>
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Independent Dual Certificates */}
              <div className="grid md:grid-cols-2 gap-4 pt-2">
                <div className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#0f172a] inline-flex items-center gap-1.5">
                      <Award className="size-4 text-[#f95c4b]" /> Project Completion Certificate
                    </span>
                    {completionCert && !completionCert.is_revoked ? (
                      <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">Issued</Badge>
                    ) : completionCert?.is_revoked ? (
                      <Badge className="bg-rose-50 text-rose-700 border-rose-200 text-[10px]">Revoked</Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px]">Pending Eligibility</Badge>
                    )}
                  </div>
                  {completionCert && !completionCert.is_revoked ? (
                    <>
                      <p className="text-[11px] font-mono font-bold text-slate-600">{completionCert.cert_id}</p>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          onClick={() => downloadPdf(renderCompletionDoc(completionCert), `Completion_${completionCert.cert_id}.pdf`)}
                          className="rounded-xl bg-[#0f172a] text-white text-xs cursor-pointer"
                        >
                          <Download className="size-3.5 mr-1" /> Download PDF
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => printPdfDocument(renderCompletionDoc(completionCert))}
                          className="rounded-xl text-xs cursor-pointer"
                        >
                          <Printer className="size-3.5 mr-1" /> Print
                        </Button>
                      </div>
                    </>
                  ) : (
                    <p className="text-[11px] text-slate-500">
                      Issued once project work passes the {project.passing_score}/100 completion evaluation.
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-purple-200 p-4 space-y-3 bg-purple-50/30">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#0f172a] inline-flex items-center gap-1.5">
                      <Sparkles className="size-4 text-[#7c3aed]" /> Skill Achievement Certificate
                    </span>
                    {skillCert && !skillCert.is_revoked ? (
                      <Badge className="bg-purple-100 text-[#7c3aed] border-purple-200 text-[10px]">Issued</Badge>
                    ) : skillCert?.is_revoked ? (
                      <Badge className="bg-rose-50 text-rose-700 border-rose-200 text-[10px]">Revoked</Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px]">Independent Assessment</Badge>
                    )}
                  </div>
                  {skillCert && !skillCert.is_revoked ? (
                    <>
                      <p className="text-[11px] font-mono font-bold text-[#7c3aed]">{skillCert.cert_id}</p>
                      <p className="text-[11px] text-slate-600">
                        Level: <strong>{skillCert.achievement_level || "Proficient"}</strong> • Score:{" "}
                        <strong>{skillCert.final_score}/100</strong>
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          onClick={() => downloadPdf(renderSkillDoc(skillCert), `Skill_${skillCert.cert_id}.pdf`)}
                          className="rounded-xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-xs cursor-pointer"
                        >
                          <Download className="size-3.5 mr-1" /> Download PDF
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => printPdfDocument(renderSkillDoc(skillCert))}
                          className="rounded-xl text-xs cursor-pointer"
                        >
                          <Printer className="size-3.5 mr-1" /> Print
                        </Button>
                      </div>
                    </>
                  ) : (
                    <p className="text-[11px] text-slate-500">
                      Issued independently after technical skill assessment criteria ({project.skill_assessment_min_score}+/100) are verified.
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-white border border-slate-200 rounded-2xl p-1 h-auto flex flex-wrap gap-1">
            <TabsTrigger value="overview" className="rounded-xl text-xs font-bold px-4 py-2">Overview & Problem</TabsTrigger>
            <TabsTrigger value="features" className="rounded-xl text-xs font-bold px-4 py-2">Features & Tech Specs</TabsTrigger>
            <TabsTrigger value="guidelines" className="rounded-xl text-xs font-bold px-4 py-2">Guidelines & Submission</TabsTrigger>
            <TabsTrigger value="evaluation" className="rounded-xl text-xs font-bold px-4 py-2">100-Mark Rubric</TabsTrigger>
            {history.length > 0 && (
              <TabsTrigger value="history" className="rounded-xl text-xs font-bold px-4 py-2">History ({history.length})</TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="overview" className="mt-5 grid md:grid-cols-2 gap-6">
            <Card className="rounded-3xl border-slate-200 bg-white">
              <CardContent className="p-6 space-y-4">
                <h3 className="text-base font-extrabold text-[#0f172a] flex items-center gap-2">
                  <BookOpen className="size-4 text-[#7c3aed]" /> Project Overview & Problem Statement
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{project.business_background}</p>
                <div className="rounded-2xl bg-[#FAF8F5] border border-slate-200 p-4">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#f95c4b] mb-1">
                    Real-World Problem Statement
                  </p>
                  <p className="text-xs sm:text-sm text-[#0f172a] leading-relaxed font-medium">
                    {project.problem_statement}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-3xl border-slate-200 bg-white">
              <CardContent className="p-6 space-y-4">
                <h3 className="text-base font-extrabold text-[#0f172a] flex items-center gap-2">
                  <Target className="size-4 text-[#f95c4b]" /> Project Objectives & Tech Stack
                </h3>
                <ul className="space-y-2.5">
                  {project.objectives.map((obj, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700">
                      <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                    Recommended Technologies
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {project.technologies.map((tech, idx) => (
                      <Badge key={idx} variant="secondary" className="rounded-xl text-xs font-bold">
                        {tech}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="features" className="mt-5 grid md:grid-cols-3 gap-6">
            <Card className="rounded-3xl border-slate-200 bg-white">
              <CardContent className="p-6 space-y-3">
                <h3 className="text-sm font-extrabold text-[#0f172a] flex items-center gap-2">
                  <Layers className="size-4 text-[#f95c4b]" /> Required Features
                </h3>
                <ul className="space-y-2">
                  {project.required_features.map((item, i) => (
                    <li key={i} className="text-xs text-slate-700 flex items-start gap-2">
                      <span className="size-1.5 rounded-full bg-[#f95c4b] mt-1.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card className="rounded-3xl border-slate-200 bg-white">
              <CardContent className="p-6 space-y-3">
                <h3 className="text-sm font-extrabold text-[#0f172a] flex items-center gap-2">
                  <Sparkles className="size-4 text-[#7c3aed]" /> Optional Enhancements
                </h3>
                <ul className="space-y-2">
                  {(project.optional_features.length > 0
                    ? project.optional_features
                    : ["Automated test suite & CI check", "Dark/light accessible theme toggle"]
                  ).map((item, i) => (
                    <li key={i} className="text-xs text-slate-700 flex items-start gap-2">
                      <span className="size-1.5 rounded-full bg-[#7c3aed] mt-1.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card className="rounded-3xl border-slate-200 bg-white">
              <CardContent className="p-6 space-y-3">
                <h3 className="text-sm font-extrabold text-[#0f172a] flex items-center gap-2">
                  <Code className="size-4 text-sky-600" /> Technical Requirements
                </h3>
                <ul className="space-y-2">
                  {project.technical_requirements.map((item, i) => (
                    <li key={i} className="text-xs text-slate-700 flex items-start gap-2">
                      <span className="size-1.5 rounded-full bg-sky-600 mt-1.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="guidelines" className="mt-5 grid md:grid-cols-2 gap-6">
            <Card className="rounded-3xl border-slate-200 bg-white">
              <CardContent className="p-6 space-y-3">
                <h3 className="text-base font-extrabold text-[#0f172a] flex items-center gap-2">
                  <ShieldCheck className="size-4 text-[#7c3aed]" /> Development Guidelines
                </h3>
                <ul className="space-y-2.5">
                  {project.guidelines.map((g, i) => (
                    <li key={i} className="text-xs sm:text-sm text-slate-700 flex items-start gap-2.5">
                      <CheckCircle2 className="size-4 text-[#7c3aed] shrink-0 mt-0.5" />
                      <span>{g}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card className="rounded-3xl border-slate-200 bg-white">
              <CardContent className="p-6 space-y-3">
                <h3 className="text-base font-extrabold text-[#0f172a] flex items-center gap-2">
                  <FileText className="size-4 text-[#f95c4b]" /> Submission Requirements
                </h3>
                <ul className="space-y-2.5">
                  {project.submission_requirements.map((s, i) => (
                    <li key={i} className="text-xs sm:text-sm text-slate-700 flex items-start gap-2.5">
                      <CheckCircle2 className="size-4 text-[#f95c4b] shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
                {files.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 space-y-1.5">
                    <p className="text-[11px] font-bold text-slate-500">Your Uploaded Files</p>
                    {files.map((f: any) => (
                      <a
                        key={f.id}
                        href={f.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between text-xs font-semibold text-[#7c3aed] hover:underline"
                      >
                        <span>{f.file_name}</span>
                        <ExternalLink className="size-3" />
                      </a>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="evaluation" className="mt-5">
            <Card className="rounded-3xl border-slate-200 bg-white">
              <CardContent className="p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-extrabold text-[#0f172a] flex items-center gap-2">
                      <BarChart3 className="size-4 text-[#7c3aed]" /> {totalRubricMarks}-Mark Evaluation Criteria
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Passing score for Project Completion Certificate: <strong>{project.passing_score}/100</strong> •
                      Independent Skill Achievement Certificate requires separate verification (minimum skill score:{" "}
                      <strong>{project.skill_assessment_min_score}/100</strong>).
                    </p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {project.evaluation_criteria.map((c) => (
                    <div key={c.key} className="rounded-2xl border border-slate-200 p-4 flex items-center justify-between bg-[#FAF8F5]">
                      <span className="text-xs font-bold text-[#0f172a]">{c.label}</span>
                      <Badge className="bg-[#0f172a] text-white font-extrabold text-xs rounded-lg">
                        {c.max} Marks
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {history.length > 0 && (
            <TabsContent value="history" className="mt-5">
              <Card className="rounded-3xl border-slate-200 bg-white">
                <CardContent className="p-6 space-y-3">
                  <h3 className="text-base font-extrabold text-[#0f172a]">Submission & Review Timeline</h3>
                  <div className="space-y-2.5">
                    {history.map((h: any) => (
                      <div key={h.id} className="rounded-2xl border border-slate-200 p-3.5 flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-extrabold text-[#0f172a] capitalize">
                            {String(h.action || "").replace(/_/g, " ")} →{" "}
                            <span className="text-[#7c3aed]">{String(h.new_status || "").replace(/_/g, " ")}</span>
                          </p>
                          {h.notes && <p className="text-xs text-slate-600 mt-1">{h.notes}</p>}
                        </div>
                        <span className="text-[11px] text-slate-400 whitespace-nowrap">
                          {new Date(h.created_at).toLocaleString("en-IN")}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
}
