import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  listProjectCatalogFn,
  enrollInProjectFn,
  type ProjectChallengeItem,
  type ProjectDomainItem,
} from "@/lib/projects";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Search,
  Target,
  ArrowRight,
  Clock,
  Layers,
  Sparkles,
  X,
  CheckCircle2,
  Rocket,
  Loader2,
  Filter,
  Award,
} from "lucide-react";
import { FadeUp } from "@/components/motion";
import { AuroraBackground } from "@/components/AuroraBackground";

export const Route = createFileRoute("/_navbar-layout/projects/")({
  loader: async () => {
    try {
      return await listProjectCatalogFn({ data: {} });
    } catch {
      return null;
    }
  },
  head: () => ({
    meta: [
      { title: "Real-World Project Challenges | Skyrovix" },
      {
        name: "description",
        content:
          "Choose a real-world project across 17 engineering and design domains, demonstrate your technical skills, and submit your completed work for 100-mark expert evaluation and dual verified SKYROVIX certification.",
      },
      { name: "robots", content: "index, follow" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Skyrovix" },
      { property: "og:title", content: "Real-World Project Challenges — Skyrovix" },
      {
        property: "og:description",
        content:
          "Explore 50+ industry-aligned software engineering, AI/ML, cloud, UI/UX, and security project challenges on Skyrovix.",
      },
      { property: "og:url", content: "https://skyrovix.in/projects" },
      { property: "og:image", content: "https://skyrovix.in/og-default.png" },
      { rel: "canonical", href: "https://skyrovix.in/projects" },
    ],
  }),
  component: ProjectsIndexPage,
});

const DIFFICULTY_STYLES: Record<string, string> = {
  beginner: "bg-emerald-50 text-emerald-700 border-emerald-200",
  intermediate: "bg-sky-50 text-sky-700 border-sky-200",
  advanced: "bg-purple-50 text-purple-700 border-purple-200",
  expert: "bg-rose-50 text-rose-700 border-rose-200",
};

const STATUS_BADGE_MAP: Record<string, { label: string; cls: string }> = {
  not_started: { label: "Enrolled", cls: "bg-slate-100 text-slate-700 border-slate-200" },
  in_progress: { label: "In Progress", cls: "bg-sky-50 text-sky-700 border-sky-200" },
  submitted: { label: "Submitted", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  under_review: { label: "Under Review", cls: "bg-purple-50 text-purple-700 border-purple-200" },
  revision_required: { label: "Revision Required", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  approved: { label: "Approved", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  rejected: { label: "Rejected", cls: "bg-rose-50 text-rose-700 border-rose-200" },
};

function ProjectsIndexPage() {
  const loaderData = Route.useLoaderData();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [search, setSearch] = useState("");
  const [selectedDomain, setSelectedDomain] = useState<string>("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("all");
  const [selectedTech, setSelectedTech] = useState<string>("all");
  const [startingProjectId, setStartingProjectId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["project-catalog", user?.id || "guest"],
    queryFn: async () => await listProjectCatalogFn({ data: {} }),
    initialData: !user && loaderData ? loaderData : undefined,
    placeholderData: loaderData ?? undefined,
  });

  const domains: ProjectDomainItem[] = (data?.domains as ProjectDomainItem[]) || [];
  const allProjects: ProjectChallengeItem[] = (data?.projects as ProjectChallengeItem[]) || [];
  const enrollmentsByProject: Record<string, string> = data?.enrollmentsByProject || {};

  const availableTechnologies = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of allProjects) {
      for (const t of p.technologies || []) {
        const clean = String(t || "").trim();
        if (!clean) continue;
        counts.set(clean, (counts.get(clean) || 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 24)
      .map(([name]) => name);
  }, [allProjects]);

  const filteredProjects = useMemo(() => {
    const q = search.toLowerCase().trim();
    return allProjects.filter((p) => {
      const matchesDomain =
        selectedDomain === "all" ||
        p.domain_slug.toLowerCase() === selectedDomain.toLowerCase();
      const matchesDiff =
        selectedDifficulty === "all" ||
        p.difficulty.toLowerCase() === selectedDifficulty.toLowerCase();
      const matchesTech =
        selectedTech === "all" ||
        (p.technologies || []).some((t) => t.toLowerCase() === selectedTech.toLowerCase());
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.domain_name.toLowerCase().includes(q) ||
        p.project_id.toLowerCase().includes(q) ||
        (p.technologies || []).some((t) => t.toLowerCase().includes(q));
      return matchesDomain && matchesDiff && matchesTech && matchesSearch;
    });
  }, [allProjects, search, selectedDomain, selectedDifficulty, selectedTech]);

  const enrollMutation = useMutation({
    mutationFn: async (projectId: string) => {
      setStartingProjectId(projectId);
      return await enrollInProjectFn({ data: { projectId } });
    },
    onSuccess: (res, projectId) => {
      qc.invalidateQueries({ queryKey: ["project-catalog"] });
      qc.invalidateQueries({ queryKey: ["my-projects-dashboard"] });
      if (res?.alreadyEnrolled) {
        toast.info("You are already enrolled. Opening your project workspace...");
      } else {
        toast.success("Project started! Added to My Projects in your dashboard.");
      }
      navigate({ to: "/projects/$id", params: { id: projectId } });
    },
    onError: (err: any) => {
      toast.error(err?.message || "Could not start project.");
    },
    onSettled: () => {
      setStartingProjectId(null);
    },
  });

  const handleStartProject = (project: ProjectChallengeItem) => {
    if (!user) {
      toast.info("Sign in with your SKYROVIX account to start this project.");
      navigate({ to: "/auth", search: { redirect: `/projects/${project.id}` } });
      return;
    }
    const existingStatus = enrollmentsByProject[project.id];
    if (existingStatus) {
      navigate({ to: "/projects/$id", params: { id: project.id } });
      return;
    }
    enrollMutation.mutate(project.id);
  };

  return (
    <div className="w-full min-h-screen bg-[#FAF8F5] text-[#0f172a] pb-24">
      {/* ─── Hero Section ─── */}
      <AuroraBackground className="border-b border-slate-200/70 bg-gradient-to-b from-[#FAF8F5] via-[#FDFBFA] to-[#F5F2FC]/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 relative z-10 text-center space-y-5">
          <FadeUp y={15} duration={0.5} delay={0.05}>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#f95c4b]/25 bg-white/90 px-4 py-1.5 text-[11px] font-extrabold tracking-widest uppercase text-[#0f172a] shadow-sm">
              <Sparkles className="size-3.5 text-[#7c3aed]" />
              <span>INDUSTRY-BASED PROJECTS</span>
              <span className="size-1 rounded-full bg-[#f95c4b]" />
              <span className="text-[#f95c4b]">SKILL VALIDATION</span>
            </div>
          </FadeUp>

          <FadeUp y={20} duration={0.6} delay={0.12}>
            <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#0f172a] leading-[1.12] max-w-4xl mx-auto">
              Real-World Project Challenges.
              <br />
              <span className="bg-gradient-to-r from-[#f95c4b] via-[#e11d48] to-[#7c3aed] bg-clip-text text-transparent">
                Build. Submit. Get Certified.
              </span>
            </h1>
          </FadeUp>

          <FadeUp y={20} duration={0.6} delay={0.2}>
            <p className="max-w-2xl mx-auto text-sm sm:text-base text-slate-600 leading-relaxed font-medium">
              Choose a real-world project, demonstrate your technical skills, and submit your completed work for expert evaluation. Earn verified SKYROVIX certificates after successful approval.
            </p>
          </FadeUp>

          <FadeUp y={15} duration={0.5} delay={0.26}>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <div className="inline-flex items-center gap-2 rounded-2xl bg-white border border-slate-200/80 px-4 py-2 text-xs font-bold text-[#0f172a] shadow-xs">
                <Layers className="size-3.5 text-[#7c3aed]" />
                <span>{domains.length || 17} Domains</span>
              </div>
              <div className="inline-flex items-center gap-2 rounded-2xl bg-white border border-slate-200/80 px-4 py-2 text-xs font-bold text-[#0f172a] shadow-xs">
                <Rocket className="size-3.5 text-[#f95c4b]" />
                <span>{allProjects.length}+ Real-World Projects</span>
              </div>
              <div className="inline-flex items-center gap-2 rounded-2xl bg-white border border-slate-200/80 px-4 py-2 text-xs font-bold text-[#0f172a] shadow-xs">
                <Award className="size-3.5 text-[#7c3aed]" />
                <span>Dual Verified Certification</span>
              </div>
              {user && (
                <Link
                  to="/dashboard"
                  search={{ tab: "projects" }}
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-[#0f172a] text-white px-4 py-2 text-xs font-bold hover:bg-[#1e293b] transition shadow-sm"
                >
                  <CheckCircle2 className="size-3.5 text-emerald-400" />
                  <span>My Projects ({Object.keys(enrollmentsByProject).length})</span>
                </Link>
              )}
            </div>
          </FadeUp>
        </div>
      </AuroraBackground>

      {/* ─── Search & Filter Section ─── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-20 -mt-8">
        <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 sm:p-5 shadow-xl backdrop-blur-xl space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            {/* Search Input */}
            <div className="relative md:col-span-6">
              <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search project title, domain, ID, or tech stack..."
                className="h-11 border-slate-200 pl-10 pr-9 text-sm bg-slate-50/80 rounded-2xl focus-visible:ring-1 focus-visible:ring-[#7c3aed]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>

            {/* Domain Select */}
            <div className="md:col-span-3">
              <select
                value={selectedDomain}
                onChange={(e) => setSelectedDomain(e.target.value)}
                aria-label="Filter by domain"
                className="w-full h-11 rounded-2xl border border-slate-200 bg-slate-50/80 px-3.5 text-xs font-semibold text-[#0f172a] focus:outline-none focus:ring-2 focus:ring-[#7c3aed]/30"
              >
                <option value="all">All 17 Domains ({allProjects.length})</option>
                {domains.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.name} ({d.project_count ?? 0})
                  </option>
                ))}
              </select>
            </div>

            {/* Technology Filter */}
            <div className="md:col-span-3">
              <select
                value={selectedTech}
                onChange={(e) => setSelectedTech(e.target.value)}
                aria-label="Filter by technology"
                className="w-full h-11 rounded-2xl border border-slate-200 bg-slate-50/80 px-3.5 text-xs font-semibold text-[#0f172a] focus:outline-none focus:ring-2 focus:ring-[#7c3aed]/30"
              >
                <option value="all">All Technologies</option>
                {availableTechnologies.map((tech) => (
                  <option key={tech} value={tech}>
                    {tech}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Domain Quick Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedDomain("all")}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                selectedDomain === "all"
                  ? "bg-[#0f172a] text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All Domains
            </button>
            {domains.map((dom) => (
              <button
                key={dom.slug}
                type="button"
                onClick={() => setSelectedDomain(dom.slug)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  selectedDomain === dom.slug
                    ? "bg-gradient-to-r from-[#f95c4b] to-[#7c3aed] text-white shadow-xs"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {dom.name}
              </button>
            ))}
          </div>

          {/* Level Tabs & Result Counter */}
          <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-slate-100">
            <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
              <span className="text-slate-400 text-[11px] font-bold uppercase tracking-wider mr-1 inline-flex items-center gap-1">
                <Filter className="size-3" /> Level:
              </span>
              {[
                { id: "all", label: "All Levels" },
                { id: "beginner", label: "Beginner" },
                { id: "intermediate", label: "Intermediate" },
                { id: "advanced", label: "Advanced" },
                { id: "expert", label: "Expert" },
              ].map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setSelectedDifficulty(lvl.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                    selectedDifficulty === lvl.id
                      ? "bg-[#7c3aed] text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {lvl.label}
                </button>
              ))}
            </div>

            <div className="text-xs font-semibold text-slate-500 ml-auto flex items-center gap-2">
              {(selectedDomain !== "all" || selectedDifficulty !== "all" || selectedTech !== "all" || search) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setSelectedDomain("all");
                    setSelectedDifficulty("all");
                    setSelectedTech("all");
                  }}
                  className="text-[#f95c4b] hover:underline font-bold cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
              <span>
                <span className="text-[#0f172a] font-extrabold">{filteredProjects.length}</span>{" "}
                {filteredProjects.length === 1 ? "Project" : "Projects"} Found
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Project Cards Grid ─── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-500">
            <Loader2 className="size-8 animate-spin text-[#7c3aed]" />
            <p className="text-sm font-medium">Loading 17 project domains and challenges...</p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="text-center py-20 bg-white border border-dashed border-slate-300 rounded-3xl">
            <Target className="size-12 mx-auto text-slate-300 mb-3" />
            <p className="text-sm font-bold text-[#0f172a]">No matching project challenges found</p>
            <p className="text-xs text-slate-500 mt-1">Try clearing filters or searching another technology.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((p) => {
              const diff = p.difficulty.toLowerCase();
              const diffCls = DIFFICULTY_STYLES[diff] || DIFFICULTY_STYLES.intermediate;
              const enrollStatus = enrollmentsByProject[p.id];
              const statusInfo = enrollStatus ? STATUS_BADGE_MAP[enrollStatus] : null;
              const isStarting = startingProjectId === p.id;

              return (
                <Card
                  key={p.id}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                >
                  <div className="h-1 w-full bg-gradient-to-r from-[#f95c4b] via-[#a855f7] to-[#7c3aed] opacity-75 group-hover:opacity-100 transition-opacity" />

                  <CardContent className="p-6 flex-1 flex flex-col justify-between space-y-5">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <Badge
                          variant="outline"
                          className="rounded-xl text-[10px] font-bold border-purple-200 bg-purple-50/70 text-[#7c3aed] px-2.5 py-0.5"
                        >
                          {p.domain_name}
                        </Badge>
                        <div className="flex items-center gap-1.5">
                          {statusInfo && (
                            <Badge variant="outline" className={`rounded-xl text-[10px] font-bold px-2 py-0.5 ${statusInfo.cls}`}>
                              {statusInfo.label}
                            </Badge>
                          )}
                          <Badge
                            variant="outline"
                            className={`rounded-xl text-[10px] font-bold capitalize px-2.5 py-0.5 ${diffCls}`}
                          >
                            {diff}
                          </Badge>
                        </div>
                      </div>

                      <div>
                        <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                          {p.project_id}
                        </p>
                        <h3 className="text-lg font-extrabold text-[#0f172a] leading-snug mt-0.5 group-hover:text-[#7c3aed] transition-colors">
                          {p.title}
                        </h3>
                      </div>

                      <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                        {p.summary}
                      </p>

                      {/* Tech Stack */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {(p.technologies || []).slice(0, 4).map((tech, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-700"
                          >
                            {tech}
                          </span>
                        ))}
                        {(p.technologies || []).length > 4 && (
                          <span className="inline-flex items-center rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-500">
                            +{p.technologies.length - 4}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 space-y-3">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="size-3.5 text-[#f95c4b]" />
                          Est. Duration: <strong className="text-[#0f172a]">{p.estimated_duration}</strong>
                        </span>
                        <span className="text-[#7c3aed] font-bold">100 Marks • Dual Cert</span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <Link
                          to="/projects/$id"
                          params={{ id: p.id }}
                          className="inline-flex items-center justify-center gap-1.5 h-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#0f172a] transition"
                        >
                          <span>View Details</span>
                        </Link>
                        <Button
                          type="button"
                          disabled={isStarting}
                          onClick={() => handleStartProject(p)}
                          className="h-10 rounded-xl bg-[#0f172a] hover:bg-[#7c3aed] text-white text-xs font-bold transition cursor-pointer"
                        >
                          {isStarting ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : enrollStatus ? (
                            <>Continue <ArrowRight className="size-3.5 ml-1" /></>
                          ) : (
                            <>Start Project <Rocket className="size-3.5 ml-1" /></>
                          )}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
