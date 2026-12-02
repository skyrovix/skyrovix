import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { getProjectDetailFn, submitProjectWorkFn, type ProjectChallengeItem } from "@/lib/projects";
import { supabase } from "@/lib/db-client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Figma,
  Github,
  Globe,
  Image as ImageIcon,
  Link2,
  Loader2,
  AlertTriangle,
  UploadCloud,
  Video,
  Sparkles,
} from "lucide-react";

export const Route = createFileRoute("/_navbar-layout/projects/$id_/submit")({
  head: () => ({
    meta: [
      { title: "Submit Project Solution | Skyrovix" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ProjectSubmitPage,
});

function isDesignProject(domainSlug?: string | null, industry?: string | null): boolean {
  const s = `${domainSlug || ""} ${industry || ""}`.toLowerCase();
  return s.includes("uiux") || s.includes("ui/ux") || s.includes("graphic");
}

function isLiveRequiredProject(domainSlug?: string | null, industry?: string | null): boolean {
  const s = `${domainSlug || ""} ${industry || ""}`.toLowerCase().replace(/[^a-z0-9]/g, "");
  return (
    s.includes("fullstack") ||
    s.includes("mern") ||
    s.includes("mean") ||
    s.includes("uiux") ||
    s.includes("mobile") ||
    s.includes("flutter") ||
    s.includes("android") ||
    s.includes("reactnative")
  );
}

function ProjectSubmitPage() {
  const { id } = Route.useParams();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [projectTitle, setProjectTitle] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [technologiesStr, setTechnologiesStr] = useState("");
  const [docUrl, setDocUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [figmaUrl, setFigmaUrl] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [screenshotFiles, setScreenshotFiles] = useState<File[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      toast.info("Please sign in to submit your project.");
      navigate({ to: "/auth", search: { redirect: `/projects/${id}/submit` } });
    }
  }, [user, loading, navigate, id]);

  const { data, isLoading } = useQuery({
    queryKey: ["project-detail-submit", id, user?.id || "guest"],
    enabled: Boolean(user?.id),
    queryFn: async () => await getProjectDetailFn({ data: { id } }),
  });

  const project: ProjectChallengeItem | null = (data?.project as ProjectChallengeItem) || null;
  const submission: any = data?.submission || null;
  const evaluation: any = data?.evaluation || null;

  useEffect(() => {
    if (!project) return;
    setProjectTitle(submission?.project_title || project.title || "");
    setGithubUrl(submission?.github_url && submission.github_url !== "pending_submission" ? submission.github_url : "");
    setDemoUrl(submission?.demo_url || "");
    setProjectDescription(submission?.project_description || "");
    setTechnologiesStr(
      Array.isArray(submission?.technologies_used) && submission.technologies_used.length > 0
        ? submission.technologies_used.join(", ")
        : (project.technologies || []).join(", ")
    );
    setDocUrl(submission?.doc_url || "");
    setVideoUrl(submission?.video_url || "");
    setFigmaUrl(submission?.figma_url || "");
    setPortfolioUrl(submission?.portfolio_url || "");
    setNotes(submission?.notes || "");
  }, [project, submission]);

  const uploadSingleFile = async (file: File, folder: string): Promise<{ fileName: string; fileUrl: string; fileSize: number }> => {
    const safeName = file.name.trim().replace(/[^a-zA-Z0-9._-]/g, "_");
    const relPath = `${user!.id}/${folder}/${Date.now()}_${safeName}`;
    const { data: upData, error } = await supabase.storage
      .from("project-submissions")
      .upload(relPath, file, { upsert: true });
    if (error) {
      throw new Error(`Upload failed for ${file.name}: ${error.message}`);
    }
    const { data: pub } = supabase.storage.from("project-submissions").getPublicUrl(upData?.path || relPath);
    return {
      fileName: safeName,
      fileUrl: (upData as any)?.publicUrl || pub.publicUrl,
      fileSize: file.size,
    };
  };

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!project) throw new Error("Project details not loaded.");
      const uploadedFiles: Array<{
        fileType: "documentation" | "screenshot" | "asset";
        fileName: string;
        fileUrl: string;
        fileSize?: number;
      }> = [];

      let resolvedDocUrl = docUrl.trim();
      const screenshotUrls: string[] = Array.isArray(submission?.screenshots_json)
        ? [...submission.screenshots_json]
        : [];

      if (docFile || screenshotFiles.length > 0) {
        setUploadingFiles(true);
        try {
          if (docFile) {
            const uploadedDoc = await uploadSingleFile(docFile, "docs");
            resolvedDocUrl = uploadedDoc.fileUrl;
            uploadedFiles.push({
              fileType: "documentation",
              fileName: uploadedDoc.fileName,
              fileUrl: uploadedDoc.fileUrl,
              fileSize: uploadedDoc.fileSize,
            });
          }
          for (const imgFile of screenshotFiles) {
            const uploadedImg = await uploadSingleFile(imgFile, "screenshots");
            screenshotUrls.push(uploadedImg.fileUrl);
            uploadedFiles.push({
              fileType: "screenshot",
              fileName: uploadedImg.fileName,
              fileUrl: uploadedImg.fileUrl,
              fileSize: uploadedImg.fileSize,
            });
          }
        } finally {
          setUploadingFiles(false);
        }
      }

      const technologiesUsed = technologiesStr
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      return await submitProjectWorkFn({
        data: {
          projectId: project.id,
          projectTitle: projectTitle.trim(),
          projectDescription: projectDescription.trim(),
          technologiesUsed,
          githubUrl: githubUrl.trim() || undefined,
          demoUrl: demoUrl.trim() || undefined,
          docUrl: resolvedDocUrl || undefined,
          videoUrl: videoUrl.trim() || undefined,
          figmaUrl: figmaUrl.trim() || undefined,
          portfolioUrl: portfolioUrl.trim() || undefined,
          screenshots: screenshotUrls,
          notes: notes.trim() || undefined,
          uploadedFiles,
        },
      });
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["project-detail", id] });
      qc.invalidateQueries({ queryKey: ["my-projects-dashboard"] });
      qc.invalidateQueries({ queryKey: ["project-catalog"] });
      toast.success(
        res.isResubmission
          ? `Revision #${res.revisionCount} submitted successfully!`
          : "Project submitted successfully! Admin has been notified."
      );
      navigate({ to: "/dashboard", search: { tab: "projects" } });
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to submit project.");
    },
  });

  if (loading || isLoading) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center bg-[#FAF8F5]">
        <Loader2 className="size-8 animate-spin text-[#7c3aed]" />
      </div>
    );
  }

  if (!project) return null;

  const isDesign = isDesignProject(project.domain_slug, project.industry);
  const liveRequired = isLiveRequiredProject(project.domain_slug, project.industry);
  const isRevision = submission?.status === "revision_required" || submission?.status === "rejected";

  return (
    <div className="w-full min-h-screen bg-[#FAF8F5] text-[#0f172a] py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/projects/$id"
            params={{ id: project.id }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#0f172a]"
          >
            <ArrowLeft className="size-3.5" /> Back to Project Specification
          </Link>
          <Badge className="rounded-xl bg-purple-50 text-[#7c3aed] border-purple-200 text-xs font-bold">
            {project.domain_name}
          </Badge>
        </div>

        {isRevision && evaluation?.feedback && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3">
            <AlertTriangle className="size-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 space-y-1">
              <p className="font-extrabold">Revision Feedback from Reviewer</p>
              <p className="leading-relaxed">{evaluation.feedback}</p>
            </div>
          </div>
        )}

        <Card className="rounded-3xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-[#0f172a] to-[#1e1b4b] text-white p-6">
            <CardTitle className="text-xl font-extrabold flex items-center gap-2">
              <Sparkles className="size-5 text-[#f95c4b]" />
              {isRevision ? "Resubmit Project Solution" : "Submit Project Solution"}
            </CardTitle>
            <CardDescription className="text-slate-300 text-xs mt-1">
              Challenge: {project.title} ({project.project_id})
            </CardDescription>
          </CardHeader>

          <CardContent className="p-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitMutation.mutate();
              }}
              className="space-y-5"
            >
              {/* Project Title */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-[#0f172a]">Project Title *</Label>
                <Input
                  required
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  placeholder="Your implemented project title"
                  className="rounded-xl h-10 text-sm"
                />
              </div>

              {/* Project Description */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-[#0f172a]">Project Description & Architecture Overview *</Label>
                <Textarea
                  required
                  rows={4}
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                  placeholder="Describe what you built, architecture decisions, key features, and challenges solved..."
                  className="rounded-xl text-sm"
                />
              </div>

              {/* Technologies Used */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-[#0f172a]">Technologies Used (comma-separated) *</Label>
                <Input
                  required
                  value={technologiesStr}
                  onChange={(e) => setTechnologiesStr(e.target.value)}
                  placeholder="React, TypeScript, Node.js, MySQL, Tailwind CSS"
                  className="rounded-xl h-10 text-sm"
                />
              </div>

              {/* GitHub & Live Deployment URLs */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-[#0f172a] flex items-center gap-1.5">
                    <Github className="size-3.5 text-[#7c3aed]" />
                    GitHub Repository URL {isDesign ? "(optional)" : "*"}
                  </Label>
                  <Input
                    type="url"
                    required={!isDesign}
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/username/project"
                    className="rounded-xl h-10 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-[#0f172a] flex items-center gap-1.5">
                    <Globe className="size-3.5 text-[#f95c4b]" />
                    Live Deployment URL {liveRequired && !isDesign ? "* (Compulsory)" : "(recommended)"}
                  </Label>
                  <Input
                    type="url"
                    required={liveRequired && !isDesign}
                    value={demoUrl}
                    onChange={(e) => setDemoUrl(e.target.value)}
                    placeholder="https://your-project.vercel.app"
                    className="rounded-xl h-10 text-sm"
                  />
                </div>
              </div>

              {/* UI/UX & Graphic Design Extra Fields */}
              {isDesign && (
                <div className="rounded-2xl border border-purple-200 bg-purple-50/40 p-4 space-y-4">
                  <p className="text-xs font-extrabold text-[#7c3aed] flex items-center gap-1.5">
                    <Figma className="size-4" /> UI/UX & Graphic Design Showcase Links
                  </p>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-[#0f172a]">Figma URL *</Label>
                      <Input
                        type="url"
                        required={!portfolioUrl && !demoUrl}
                        value={figmaUrl}
                        onChange={(e) => setFigmaUrl(e.target.value)}
                        placeholder="https://www.figma.com/file/..."
                        className="rounded-xl h-10 text-sm bg-white"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-[#0f172a] flex items-center gap-1">
                        <Link2 className="size-3.5" /> Portfolio / Behance / Dribbble URL
                      </Label>
                      <Input
                        type="url"
                        value={portfolioUrl}
                        onChange={(e) => setPortfolioUrl(e.target.value)}
                        placeholder="https://www.behance.net/gallery/..."
                        className="rounded-xl h-10 text-sm bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Documentation URL or PDF File Upload */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-[#0f172a] flex items-center gap-1.5">
                    <FileText className="size-3.5 text-slate-600" /> Documentation URL (or upload PDF)
                  </Label>
                  <Input
                    type="url"
                    value={docUrl}
                    onChange={(e) => setDocUrl(e.target.value)}
                    placeholder="https://docs.google.com/... or Notion URL"
                    className="rounded-xl h-10 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-[#0f172a] flex items-center gap-1.5">
                    <UploadCloud className="size-3.5 text-[#7c3aed]" /> Documentation PDF Upload
                  </Label>
                  <Input
                    type="file"
                    accept=".pdf,.txt,.zip"
                    onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                    className="rounded-xl h-10 text-xs cursor-pointer"
                  />
                </div>
              </div>

              {/* Project Screenshots & Optional Demo Video */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-[#0f172a] flex items-center gap-1.5">
                    <ImageIcon className="size-3.5 text-[#f95c4b]" /> Project Screenshots (PNG/JPG/WEBP)
                  </Label>
                  <Input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    onChange={(e) => setScreenshotFiles(Array.from(e.target.files || []))}
                    className="rounded-xl h-10 text-xs cursor-pointer"
                  />
                  {screenshotFiles.length > 0 && (
                    <p className="text-[11px] text-emerald-700 font-semibold">
                      {screenshotFiles.length} screenshot(s) ready to upload
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-[#0f172a] flex items-center gap-1.5">
                    <Video className="size-3.5 text-slate-600" /> Demo Video URL (optional)
                  </Label>
                  <Input
                    type="url"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://www.loom.com/share/... or YouTube"
                    className="rounded-xl h-10 text-sm"
                  />
                </div>
              </div>

              {/* Additional Notes */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-[#0f172a]">Additional Reviewer Notes (optional)</Label>
                <Textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Test credentials, setup highlights, or changes made in this revision..."
                  className="rounded-xl text-sm"
                />
              </div>

              <Button
                type="submit"
                disabled={submitMutation.isPending || uploadingFiles}
                className="w-full h-12 rounded-xl bg-gradient-to-r from-[#f95c4b] to-[#7c3aed] text-white font-extrabold text-sm shadow-md hover:opacity-95 cursor-pointer"
              >
                {submitMutation.isPending || uploadingFiles ? (
                  <><Loader2 className="size-4 animate-spin mr-2" /> {uploadingFiles ? "Uploading files..." : "Submitting Project..."}</>
                ) : (
                  <><CheckCircle2 className="size-4 mr-2" /> {isRevision ? "Resubmit Project for Review" : "Submit Project for Evaluation"}</>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
