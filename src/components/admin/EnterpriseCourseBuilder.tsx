import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  FolderPlus,
  HelpCircle,
  Layers,
  Link2,
  ListVideo,
  Play,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Video,
  X,
  Youtube,
} from "lucide-react";

// ─── YouTube Helpers ──────────────────────────────────────────────────────────
export function extractYouTubeId(input: string): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id ? id.slice(0, 11) : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      const v = url.searchParams.get("v");
      if (v) return v.slice(0, 11);
      const parts = url.pathname.split("/").filter(Boolean);
      if (parts.length >= 2 && ["embed", "shorts", "live", "v"].includes(parts[0])) {
        return parts[1].slice(0, 11);
      }
    }
  } catch {
    const m = trimmed.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([a-zA-Z0-9_-]{11})/);
    if (m?.[1]) return m[1];
  }
  return null;
}

function getYouTubeThumbnail(url: string): string | null {
  const id = extractYouTubeId(url);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
}

function toYouTubeEmbedUrl(url: string): string {
  const id = extractYouTubeId(url);
  return id ? `https://www.youtube.com/embed/${id}` : url;
}

function parseDurationSeconds(dur: string): number {
  const parts = String(dur || "10:00")
    .trim()
    .split(":")
    .map((n) => parseInt(n, 10) || 0);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return (parts[0] || 10) * 60;
}

function formatTotalDuration(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${Math.max(1, mins)}m`;
}

// ─── Types matching Skyrovix Course VideoCourse schema ────────────────────────
interface ResourceLink {
  title: string;
  url: string;
  type: "github" | "pdf" | "doc" | "link";
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface VideoLesson {
  id: string;
  title: string;
  subModule?: string;
  duration: string;
  durationSeconds: number;
  videoUrl: string;
  summary: string;
  chapters: Array<{ title: string; time: string; timeSeconds: number }>;
  notes: string;
  transcript: string;
  resources: ResourceLink[];
  quiz?: QuizQuestion;
}

interface SubModuleItem {
  id: string;
  title: string;
  duration?: string;
}

interface CourseModule {
  id: string;
  title: string;
  duration: string;
  subModules: SubModuleItem[];
  lessons: VideoLesson[];
}

interface BuilderCourse {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  videoFormatType: "practical" | "theoretical";
  level: "Beginner" | "Intermediate" | "Advanced" | "All Levels";
  badge: string;
  accentColor: string;
  isFree: boolean;
  price: number;
  originalPrice: number;
  instructor: string;
  thumbnail: string;
  description: string;
  learningOutcomes: string[];
  prerequisites: string[];
  isPublished: boolean;
  modules: CourseModule[];
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function createEmptyCourse(): BuilderCourse {
  const firstSubTitle = "Getting Started & Setup";
  return {
    id: "",
    slug: "",
    title: "",
    subtitle: "",
    category: "Full Stack",
    videoFormatType: "practical",
    level: "All Levels",
    badge: "NEW • YOUTUBE TRACK",
    accentColor: "#FB4400",
    isFree: false,
    price: 99,
    originalPrice: 999,
    instructor: "Skyrovix Team",
    thumbnail: "",
    description: "",
    learningOutcomes: [
      "Build production-grade projects step by step from scratch",
      "Master real-world architecture, debugging, and deployment workflows",
    ],
    prerequisites: ["Basic computer knowledge and willingness to learn"],
    isPublished: true,
    modules: [
      {
        id: uid("mod"),
        title: "Module 1: Foundations & Core Concepts",
        duration: "15m",
        subModules: [{ id: uid("sub"), title: firstSubTitle, duration: "15m" }],
        lessons: [
          {
            id: uid("les"),
            title: "1. Introduction & Course Roadmap",
            subModule: firstSubTitle,
            duration: "15:00",
            durationSeconds: 900,
            videoUrl: "",
            summary: "Overview of the curriculum, tools required, and final project walkthrough.",
            chapters: [],
            notes: "",
            transcript: "",
            resources: [],
          },
        ],
      },
    ],
  };
}

function getToken(): string {
  try {
    const raw = localStorage.getItem("skyrovix_auth_session");
    return raw ? JSON.parse(raw)?.access_token || "" : "";
  } catch {
    return "";
  }
}

async function apiReq<T = any>(path: string, init: RequestInit = {}): Promise<T> {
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

export function EnterpriseCourseBuilder() {
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogFilter, setCatalogFilter] = useState<"all" | "published" | "draft">("all");

  const [draft, setDraft] = useState<BuilderCourse>(createEmptyCourse);
  const [activeStudioTab, setActiveStudioTab] = useState<"details" | "curriculum" | "preview">("curriculum");
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  const [editingLessonLoc, setEditingLessonLoc] = useState<{ modIdx: number; lesIdx: number } | null>({
    modIdx: 0,
    lesIdx: 0,
  });
  const [previewVideoUrl, setPreviewVideoUrl] = useState<string | null>(null);
  const [bulkModuleIdx, setBulkModuleIdx] = useState<number | null>(null);
  const [bulkSubModule, setBulkSubModule] = useState<string>("");
  const [bulkLines, setBulkLines] = useState("");
  const [newOutcome, setNewOutcome] = useState("");
  const [newPrereq, setNewPrereq] = useState("");
  const [newSubTitleMap, setNewSubTitleMap] = useState<Record<string, string>>({});

  const loadCourses = async () => {
    setLoading(true);
    try {
      const res = await apiReq<{ courses: any[] }>("/admin/courses");
      setCourses(res.courses || []);
    } catch (err: any) {
      toast.error(err.message || "Failed to load courses");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const stats = useMemo(() => {
    let totalModules = draft.modules.length;
    let totalSubModules = 0;
    let totalLessons = 0;
    let totalSeconds = 0;
    let validYouTubeCount = 0;

    for (const m of draft.modules) {
      totalSubModules += m.subModules?.length || 0;
      totalLessons += m.lessons?.length || 0;
      for (const l of m.lessons || []) {
        totalSeconds += l.durationSeconds || parseDurationSeconds(l.duration);
        if (extractYouTubeId(l.videoUrl)) validYouTubeCount++;
      }
    }

    return {
      totalModules,
      totalSubModules,
      totalLessons,
      validYouTubeCount,
      totalDuration: formatTotalDuration(totalSeconds),
    };
  }, [draft.modules]);

  const filteredCatalog = useMemo(() => {
    return courses.filter((c) => {
      if (catalogFilter === "published" && !c.is_published) return false;
      if (catalogFilter === "draft" && c.is_published) return false;
      if (!catalogSearch.trim()) return true;
      const q = catalogSearch.toLowerCase();
      return (
        String(c.name || "").toLowerCase().includes(q) ||
        String(c.slug || "").toLowerCase().includes(q) ||
        String(c.category || "").toLowerCase().includes(q)
      );
    });
  }, [courses, catalogSearch, catalogFilter]);

  const loadCourseIntoBuilder = (row: any) => {
    const rawMods =
      typeof row.curriculum_json === "string"
        ? JSON.parse(row.curriculum_json || "[]")
        : Array.isArray(row.curriculum_json)
        ? row.curriculum_json
        : [];
    const meta =
      typeof row.metadata_json === "string"
        ? JSON.parse(row.metadata_json || "{}")
        : row.metadata_json || {};

    const normalizedModules: CourseModule[] = rawMods.map((m: any, idx: number) => {
      const lessons: VideoLesson[] = (m.lessons || []).map((l: any, lIdx: number) => ({
        id: l.id || uid("les"),
        title: l.title || `Lesson ${lIdx + 1}`,
        subModule: l.subModule || "",
        duration: l.duration || "10:00",
        durationSeconds: Number(l.durationSeconds || parseDurationSeconds(l.duration || "10:00")),
        videoUrl: l.videoUrl || "",
        summary: l.summary || "",
        chapters: Array.isArray(l.chapters) ? l.chapters : [],
        notes: l.notes || "",
        transcript: l.transcript || "",
        resources: Array.isArray(l.resources) ? l.resources : [],
        quiz: l.quiz || undefined,
      }));

      // Derive subModules if lessons reference subModule strings not listed in subModules
      const existingSubs: SubModuleItem[] = Array.isArray(m.subModules) ? [...m.subModules] : [];
      const seen = new Set(existingSubs.map((s) => s.title));
      for (const l of lessons) {
        if (l.subModule && !seen.has(l.subModule)) {
          seen.add(l.subModule);
          existingSubs.push({ id: uid("sub"), title: l.subModule });
        }
      }

      return {
        id: m.id || uid("mod"),
        title: m.title || `Module ${idx + 1}`,
        duration: m.duration || "30m",
        subModules: existingSubs,
        lessons,
      };
    });

    if (normalizedModules.length === 0) {
      normalizedModules.push(...createEmptyCourse().modules);
    }

    const exp: Record<string, boolean> = {};
    normalizedModules.forEach((m, i) => {
      exp[m.id] = i === 0;
    });
    setExpandedModules(exp);

    setDraft({
      id: row.id,
      slug: row.slug || row.id,
      title: row.name || "",
      subtitle: meta.subtitle || "",
      category: row.category || "Full Stack",
      videoFormatType: meta.videoFormatType === "theoretical" ? "theoretical" : "practical",
      level: row.difficulty || "All Levels",
      badge: meta.badge || "",
      accentColor: meta.accentColor || "#FB4400",
      isFree: meta.isFree ?? Number(row.price || 0) === 0,
      price: Number(row.price || 0),
      originalPrice: Number(row.original_price || 0),
      instructor: row.instructor || "Skyrovix Team",
      thumbnail: row.thumbnail_url || "",
      description: row.short_description || "",
      learningOutcomes: Array.isArray(meta.learningOutcomes) ? meta.learningOutcomes : [],
      prerequisites: Array.isArray(meta.prerequisites) ? meta.prerequisites : [],
      isPublished: row.is_published !== 0,
      modules: normalizedModules,
    });
    setEditingLessonLoc(normalizedModules[0]?.lessons?.length ? { modIdx: 0, lesIdx: 0 } : null);
    toast.info(`Loaded "${row.name}" into Course Builder`);
  };

  const handleSave = async (publishState: boolean) => {
    if (!draft.title.trim()) {
      toast.error("Course Title is required");
      setActiveStudioTab("details");
      return;
    }

    const slug =
      draft.slug.trim() ||
      draft.title
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    const courseId = draft.id.trim() || `vid-${slug}`;

    // Auto-pick first YouTube thumbnail if no thumbnail set
    let resolvedThumb = draft.thumbnail.trim();
    if (!resolvedThumb) {
      for (const m of draft.modules) {
        for (const l of m.lessons) {
          const ytThumb = getYouTubeThumbnail(l.videoUrl);
          if (ytThumb) {
            resolvedThumb = ytThumb;
            break;
          }
        }
        if (resolvedThumb) break;
      }
    }

    // Recompute module durations cleanly
    const modulesToSave = draft.modules.map((m) => {
      const modSec = m.lessons.reduce(
        (sum, l) => sum + (l.durationSeconds || parseDurationSeconds(l.duration)),
        0
      );
      return {
        ...m,
        duration: formatTotalDuration(modSec),
      };
    });

    setSaving(true);
    try {
      await apiReq(`/admin/courses/${encodeURIComponent(courseId)}`, {
        method: "PUT",
        body: JSON.stringify({
          slug,
          name: draft.title.trim(),
          short_description: draft.description.trim() || draft.subtitle.trim(),
          course_type: "video",
          category: draft.category,
          difficulty: draft.level,
          instructor: draft.instructor.trim() || "Skyrovix Team",
          price: draft.isFree ? 0 : Number(draft.price || 0),
          original_price: draft.isFree ? 0 : Number(draft.originalPrice || 0),
          thumbnail_url: resolvedThumb || null,
          is_published: publishState,
          totalDuration: stats.totalDuration,
          totalLectures: stats.totalLessons,
          subtitle: draft.subtitle.trim(),
          badge: draft.badge.trim(),
          accentColor: draft.accentColor,
          videoFormatType: draft.videoFormatType,
          isFree: draft.isFree,
          learningOutcomes: draft.learningOutcomes,
          prerequisites: draft.prerequisites,
          modules: modulesToSave,
        }),
      });

      setDraft((prev) => ({
        ...prev,
        id: courseId,
        slug,
        thumbnail: resolvedThumb,
        isPublished: publishState,
        modules: modulesToSave,
      }));
      toast.success(
        publishState
          ? `Published "${draft.title}" live to skyrovix.online (${stats.totalModules} modules, ${stats.totalLessons} YouTube lessons)!`
          : `Saved "${draft.title}" as Draft`
      );
      loadCourses();
    } catch (err: any) {
      toast.error(err.message || "Failed to save course");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCourse = async (id: string, name: string) => {
    try {
      await apiReq(`/admin/courses/${encodeURIComponent(id)}`, { method: "DELETE" });
      toast.success(`Deleted "${name}"`);
      if (draft.id === id) setDraft(createEmptyCourse());
      loadCourses();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // ─── Module Mutations ───────────────────────────────────────────────────────
  const addModule = () => {
    const num = draft.modules.length + 1;
    const mod: CourseModule = {
      id: uid("mod"),
      title: `Module ${num}: New Module`,
      duration: "10m",
      subModules: [{ id: uid("sub"), title: "Core Topic 1" }],
      lessons: [],
    };
    setDraft((p) => ({ ...p, modules: [...p.modules, mod] }));
    setExpandedModules((e) => ({ ...e, [mod.id]: true }));
  };

  const moveModule = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= draft.modules.length) return;
    setDraft((p) => {
      const next = [...p.modules];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...p, modules: next };
    });
  };

  const duplicateModule = (idx: number) => {
    const src = draft.modules[idx];
    const copy: CourseModule = {
      ...src,
      id: uid("mod"),
      title: `${src.title} (Copy)`,
      subModules: src.subModules.map((s) => ({ ...s, id: uid("sub") })),
      lessons: src.lessons.map((l) => ({ ...l, id: uid("les") })),
    };
    setDraft((p) => {
      const next = [...p.modules];
      next.splice(idx + 1, 0, copy);
      return { ...p, modules: next };
    });
    setExpandedModules((e) => ({ ...e, [copy.id]: true }));
  };

  const deleteModule = (idx: number) => {
    if (draft.modules.length <= 1) {
      toast.error("Course must have at least 1 module");
      return;
    }
    setDraft((p) => ({ ...p, modules: p.modules.filter((_, i) => i !== idx) }));
    setEditingLessonLoc(null);
  };

  // ─── Sub-Module Mutations ───────────────────────────────────────────────────
  const addSubModule = (modIdx: number) => {
    const mod = draft.modules[modIdx];
    const inputTitle = (newSubTitleMap[mod.id] || "").trim();
    const title = inputTitle || `Sub-Module ${mod.subModules.length + 1}`;
    setDraft((p) => {
      const mods = [...p.modules];
      mods[modIdx] = {
        ...mods[modIdx],
        subModules: [...mods[modIdx].subModules, { id: uid("sub"), title }],
      };
      return { ...p, modules: mods };
    });
    setNewSubTitleMap((m) => ({ ...m, [mod.id]: "" }));
  };

  const renameSubModule = (modIdx: number, subIdx: number, newTitle: string) => {
    const oldTitle = draft.modules[modIdx].subModules[subIdx]?.title;
    setDraft((p) => {
      const mods = [...p.modules];
      const subs = [...mods[modIdx].subModules];
      subs[subIdx] = { ...subs[subIdx], title: newTitle };
      const lessons = mods[modIdx].lessons.map((l) =>
        l.subModule === oldTitle ? { ...l, subModule: newTitle } : l
      );
      mods[modIdx] = { ...mods[modIdx], subModules: subs, lessons };
      return { ...p, modules: mods };
    });
  };

  const deleteSubModule = (modIdx: number, subIdx: number) => {
    const removedTitle = draft.modules[modIdx].subModules[subIdx]?.title;
    setDraft((p) => {
      const mods = [...p.modules];
      mods[modIdx] = {
        ...mods[modIdx],
        subModules: mods[modIdx].subModules.filter((_, i) => i !== subIdx),
        lessons: mods[modIdx].lessons.map((l) =>
          l.subModule === removedTitle ? { ...l, subModule: "" } : l
        ),
      };
      return { ...p, modules: mods };
    });
  };

  // ─── Lesson Mutations ───────────────────────────────────────────────────────
  const addLesson = (modIdx: number, defaultSubModule = "") => {
    const mod = draft.modules[modIdx];
    const nextNum = mod.lessons.length + 1;
    const lesson: VideoLesson = {
      id: uid("les"),
      title: `${nextNum}. New YouTube Lesson`,
      subModule: defaultSubModule || mod.subModules[0]?.title || "",
      duration: "10:00",
      durationSeconds: 600,
      videoUrl: "",
      summary: "",
      chapters: [],
      notes: "",
      transcript: "",
      resources: [],
    };
    setDraft((p) => {
      const mods = [...p.modules];
      mods[modIdx] = { ...mods[modIdx], lessons: [...mods[modIdx].lessons, lesson] };
      return { ...p, modules: mods };
    });
    setExpandedModules((e) => ({ ...e, [mod.id]: true }));
    setEditingLessonLoc({ modIdx, lesIdx: mod.lessons.length });
  };

  const updateLesson = (modIdx: number, lesIdx: number, patch: Partial<VideoLesson>) => {
    setDraft((p) => {
      const mods = [...p.modules];
      const lessons = [...mods[modIdx].lessons];
      const current = lessons[lesIdx];
      if (!current) return p;
      const updated = { ...current, ...patch };
      if (patch.duration !== undefined) {
        updated.durationSeconds = parseDurationSeconds(patch.duration);
      }
      lessons[lesIdx] = updated;
      mods[modIdx] = { ...mods[modIdx], lessons };
      return { ...p, modules: mods };
    });
  };

  const moveLesson = (modIdx: number, lesIdx: number, dir: -1 | 1) => {
    const lessons = draft.modules[modIdx].lessons;
    const target = lesIdx + dir;
    if (target < 0 || target >= lessons.length) return;
    setDraft((p) => {
      const mods = [...p.modules];
      const next = [...mods[modIdx].lessons];
      [next[lesIdx], next[target]] = [next[target], next[lesIdx]];
      mods[modIdx] = { ...mods[modIdx], lessons: next };
      return { ...p, modules: mods };
    });
    if (editingLessonLoc?.modIdx === modIdx && editingLessonLoc?.lesIdx === lesIdx) {
      setEditingLessonLoc({ modIdx, lesIdx: target });
    }
  };

  const deleteLesson = (modIdx: number, lesIdx: number) => {
    setDraft((p) => {
      const mods = [...p.modules];
      mods[modIdx] = {
        ...mods[modIdx],
        lessons: mods[modIdx].lessons.filter((_, i) => i !== lesIdx),
      };
      return { ...p, modules: mods };
    });
    setEditingLessonLoc(null);
  };

  const handleBulkImportYouTube = () => {
    if (bulkModuleIdx === null) return;
    const lines = bulkLines
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      toast.error("Paste at least one YouTube link");
      return;
    }

    const baseCount = draft.modules[bulkModuleIdx]?.lessons.length || 0;
    const imported: VideoLesson[] = [];

    lines.forEach((line, i) => {
      const parts = line.split("|").map((s) => s.trim());
      let title = `Lesson ${baseCount + i + 1}`;
      let url = line;
      let duration = "12:00";

      if (parts.length >= 2) {
        title = parts[0] || title;
        url = parts[1];
        if (parts[2]) duration = parts[2];
      }

      if (extractYouTubeId(url)) {
        imported.push({
          id: uid("les"),
          title,
          subModule: bulkSubModule || draft.modules[bulkModuleIdx]?.subModules[0]?.title || "",
          duration,
          durationSeconds: parseDurationSeconds(duration),
          videoUrl: url,
          summary: "",
          chapters: [],
          notes: "",
          transcript: "",
          resources: [],
        });
      }
    });

    if (imported.length === 0) {
      toast.error("No valid YouTube URLs found in the pasted lines");
      return;
    }

    setDraft((p) => {
      const mods = [...p.modules];
      mods[bulkModuleIdx] = {
        ...mods[bulkModuleIdx],
        lessons: [...mods[bulkModuleIdx].lessons, ...imported],
      };
      return { ...p, modules: mods };
    });

    toast.success(`Imported ${imported.length} YouTube lessons!`);
    setBulkModuleIdx(null);
    setBulkLines("");
  };

  const activeLesson =
    editingLessonLoc &&
    draft.modules[editingLessonLoc.modIdx]?.lessons[editingLessonLoc.lesIdx]
      ? draft.modules[editingLessonLoc.modIdx].lessons[editingLessonLoc.lesIdx]
      : null;

  return (
    <div className="space-y-6">
      {/* Inline YouTube Video Preview Modal */}
      {previewVideoUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-3xl overflow-hidden rounded-2xl bg-slate-950 border border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3 text-white">
              <span className="text-xs font-bold flex items-center gap-2">
                <Youtube className="size-4 text-red-500" />
                YouTube Lesson Preview
              </span>
              <button
                type="button"
                onClick={() => setPreviewVideoUrl(null)}
                className="rounded-lg p-1 hover:bg-slate-800 text-slate-300 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="aspect-video w-full bg-black">
              <iframe
                src={toYouTubeEmbedUrl(previewVideoUrl)}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                title="YouTube Preview"
              />
            </div>
          </div>
        </div>
      )}

      {/* Bulk YouTube Importer Modal */}
      {bulkModuleIdx !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-xl shadow-2xl">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Youtube className="size-4 text-red-600" />
                  Bulk Import YouTube Links
                </CardTitle>
                <CardDescription className="text-xs">
                  Paste one YouTube link per line, or format as: <code>Title | YouTube URL | Duration</code>
                </CardDescription>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setBulkModuleIdx(null)}>
                <X className="size-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label className="text-xs">Assign to Sub-Module</Label>
                <select
                  value={bulkSubModule}
                  onChange={(e) => setBulkSubModule(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                >
                  <option value="">Module Root (No Sub-Module)</option>
                  {(draft.modules[bulkModuleIdx]?.subModules || []).map((s) => (
                    <option key={s.id} value={s.title}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
              <Textarea
                rows={7}
                placeholder={`1. React Hooks Intro | https://youtu.be/dQw4w9WgXcQ | 14:20\n2. State Management | https://www.youtube.com/watch?v=dQw4w9WgXcQ | 18:10\nhttps://youtu.be/dQw4w9WgXcQ`}
                value={bulkLines}
                onChange={(e) => setBulkLines(e.target.value)}
                className="font-mono text-xs"
              />
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setBulkModuleIdx(null)}>
                  Cancel
                </Button>
                <Button size="sm" onClick={handleBulkImportYouTube}>
                  <Upload className="size-3.5 mr-1.5" /> Import Lessons
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Top Enterprise Header & Sticky Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-white p-4 shadow-xs">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Badge className="bg-indigo-600 text-white hover:bg-indigo-600 text-[10px]">
              ENTERPRISE COURSE STUDIO
            </Badge>
            <Badge variant={draft.isPublished ? "default" : "secondary"} className="text-[10px]">
              {draft.id ? (draft.isPublished ? "LIVE ON SKYROVIX.ONLINE" : "DRAFT") : "NEW COURSE"}
            </Badge>
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            {draft.title || "Untitled YouTube Course"}
          </h2>
          <p className="text-xs text-muted-foreground">
            {stats.totalModules} Modules • {stats.totalSubModules} Sub-Modules •{" "}
            {stats.totalLessons} Lessons ({stats.validYouTubeCount} YouTube linked) •{" "}
            {stats.totalDuration}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const fresh = createEmptyCourse();
              setDraft(fresh);
              setExpandedModules({ [fresh.modules[0].id]: true });
              setEditingLessonLoc({ modIdx: 0, lesIdx: 0 });
              setActiveStudioTab("details");
            }}
          >
            <Plus className="size-3.5 mr-1" /> New Course
          </Button>
          <Button variant="outline" size="sm" disabled={saving} onClick={() => handleSave(false)}>
            <Save className="size-3.5 mr-1" /> Save Draft
          </Button>
          <Button
            size="sm"
            disabled={saving}
            onClick={() => handleSave(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            <Sparkles className="size-3.5 mr-1.5" />
            {saving ? "Publishing..." : "Publish to skyrovix.online"}
          </Button>
          <a
            href={
              typeof window !== "undefined" && window.location.hostname === "localhost"
                ? "http://localhost:3000"
                : "https://skyrovix.online"
            }
            target="_blank"
            rel="noreferrer"
          >
            <Button variant="ghost" size="sm">
              <ExternalLink className="size-3.5" />
            </Button>
          </a>
        </div>
      </div>

      {/* Main Split Workspace: Left Course Directory | Right Enterprise Builder */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: Existing Courses Directory */}
        <Card className="xl:col-span-4">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <BookOpen className="size-4 text-indigo-600" />
                Course Directory ({courses.length})
              </CardTitle>
              <Button size="sm" variant="ghost" onClick={loadCourses} disabled={loading}>
                <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
              </Button>
            </div>
            <div className="relative mt-2">
              <Search className="size-3.5 text-slate-400 absolute left-3 top-2.5" />
              <Input
                placeholder="Search courses..."
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                className="pl-8 h-8 text-xs"
              />
            </div>
            <div className="flex gap-1 pt-2">
              {(["all", "published", "draft"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setCatalogFilter(f)}
                  className={`flex-1 rounded-lg py-1 text-[11px] font-semibold capitalize cursor-pointer ${
                    catalogFilter === f
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[680px] overflow-y-auto">
            {filteredCatalog.map((c) => {
              const isSelected = draft.id === c.id;
              return (
                <div
                  key={c.id}
                  onClick={() => loadCourseIntoBuilder(c)}
                  className={`rounded-xl border p-3 text-xs cursor-pointer transition-all ${
                    isSelected
                      ? "border-indigo-500 bg-indigo-50/70 shadow-xs"
                      : "border-slate-200 bg-white hover:border-indigo-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{c.name}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {c.category || "Course"} • {Number(c.price || 0) > 0 ? `₹${c.price}` : "Free"} •{" "}
                        {c.total_topics || 0} lessons
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Badge
                        variant={c.is_published ? "default" : "secondary"}
                        className="text-[9px] px-1.5"
                      >
                        {c.is_published ? "Live" : "Draft"}
                      </Badge>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCourse(c.id, c.name);
                        }}
                        className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50"
                        title="Delete course"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            {filteredCatalog.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-6">
                No courses in database yet. Click <strong>New Course</strong> to create your first YouTube course.
              </p>
            )}
          </CardContent>
        </Card>

        {/* RIGHT: Enterprise Builder Tabs */}
        <div className="xl:col-span-8 space-y-4">
          {/* Studio Tab Switcher */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveStudioTab("details")}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                activeStudioTab === "details"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <FileText className="size-3.5" />
              1. Course Details & Pricing
            </button>
            <button
              type="button"
              onClick={() => setActiveStudioTab("curriculum")}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                activeStudioTab === "curriculum"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Layers className="size-3.5" />
              2. Modules, Sub-Modules & YouTube Links ({stats.totalLessons})
            </button>
            <button
              type="button"
              onClick={() => setActiveStudioTab("preview")}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                activeStudioTab === "preview"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Eye className="size-3.5" />
              3. Student Preview
            </button>
          </div>

          {/* TAB 1: DETAILS & PRICING */}
          {activeStudioTab === "details" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Course Metadata, Pricing & Branding</CardTitle>
                <CardDescription className="text-xs">
                  Configure how this course appears on skyrovix.online catalog and checkout.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Course Title *</Label>
                    <Input
                      placeholder="e.g. Complete React & Node.js Bootcamp"
                      value={draft.title}
                      onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">URL Slug (auto if blank)</Label>
                    <Input
                      placeholder="react-nodejs-bootcamp"
                      value={draft.slug}
                      onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Short Subtitle</Label>
                  <Input
                    placeholder="Zero to Production with TypeScript, Express, MySQL & Deployment"
                    value={draft.subtitle}
                    onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Category</Label>
                    <select
                      value={draft.category}
                      onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                    >
                      <option value="Full Stack">Full Stack</option>
                      <option value="Frontend">Frontend</option>
                      <option value="Backend">Backend</option>
                      <option value="Database">Database</option>
                      <option value="Data Science">Data Science</option>
                      <option value="AI & ML">AI & ML</option>
                      <option value="Python">Python</option>
                      <option value="Java">Java</option>
                      <option value="Cyber Security">Cyber Security</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Video Course Type</Label>
                    <select
                      value={draft.videoFormatType}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          videoFormatType: e.target.value === "theoretical" ? "theoretical" : "practical",
                        })
                      }
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                    >
                      <option value="practical">Practical Video Course (Hands-On Projects)</option>
                      <option value="theoretical">Theoretical Video Course (Concepts &amp; Architecture)</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Level</Label>
                    <select
                      value={draft.level}
                      onChange={(e) => setDraft({ ...draft, level: e.target.value as any })}
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                    >
                      <option value="All Levels">All Levels</option>
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Instructor</Label>
                    <Input
                      value={draft.instructor}
                      onChange={(e) => setDraft({ ...draft, instructor: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Badge Label</Label>
                    <Input
                      placeholder="NEW • ₹99"
                      value={draft.badge}
                      onChange={(e) => setDraft({ ...draft, badge: e.target.value })}
                    />
                  </div>
                </div>

                {/* Pricing */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-900">Free / Paid Pricing</p>
                      <p className="text-[11px] text-muted-foreground">
                        Paid courses automatically use Cashfree checkout on skyrovix.online.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold">{draft.isFree ? "Free" : "Paid"}</span>
                      <Switch
                        checked={draft.isFree}
                        onCheckedChange={(v) => setDraft({ ...draft, isFree: v })}
                      />
                    </div>
                  </div>
                  {!draft.isFree && (
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div className="space-y-1">
                        <Label className="text-xs">Sale Price (INR ₹)</Label>
                        <Input
                          type="number"
                          min="0"
                          value={draft.price}
                          onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) })}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Original Price (INR ₹)</Label>
                        <Input
                          type="number"
                          min="0"
                          value={draft.originalPrice}
                          onChange={(e) =>
                            setDraft({ ...draft, originalPrice: Number(e.target.value) })
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Thumbnail */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">Course Thumbnail URL</Label>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        for (const m of draft.modules) {
                          for (const l of m.lessons) {
                            const thumb = getYouTubeThumbnail(l.videoUrl);
                            if (thumb) {
                              setDraft((p) => ({ ...p, thumbnail: thumb }));
                              toast.success("Thumbnail fetched from first YouTube video!");
                              return;
                            }
                          }
                        }
                        toast.error("Add at least one valid YouTube URL in Curriculum first");
                      }}
                    >
                      <Youtube className="size-3.5 mr-1 text-red-600" />
                      Auto-Fetch from 1st YouTube Video
                    </Button>
                  </div>
                  <Input
                    placeholder="https://img.youtube.com/vi/.../hqdefault.jpg"
                    value={draft.thumbnail}
                    onChange={(e) => setDraft({ ...draft, thumbnail: e.target.value })}
                  />
                  {draft.thumbnail && (
                    <img
                      src={draft.thumbnail}
                      alt="Course Thumbnail"
                      className="h-32 w-56 rounded-xl border object-cover"
                    />
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Full Course Description</Label>
                  <Textarea
                    rows={3}
                    placeholder="Detailed syllabus summary..."
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  />
                </div>

                {/* Learning Outcomes & Prerequisites */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2 rounded-xl border p-3">
                    <Label className="text-xs font-bold">What Students Will Learn</Label>
                    <div className="flex gap-1.5">
                      <Input
                        placeholder="Add learning outcome..."
                        value={newOutcome}
                        onChange={(e) => setNewOutcome(e.target.value)}
                        className="h-8 text-xs"
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          if (!newOutcome.trim()) return;
                          setDraft((p) => ({
                            ...p,
                            learningOutcomes: [...p.learningOutcomes, newOutcome.trim()],
                          }));
                          setNewOutcome("");
                        }}
                      >
                        Add
                      </Button>
                    </div>
                    <ul className="space-y-1 text-xs">
                      {draft.learningOutcomes.map((item, idx) => (
                        <li key={idx} className="flex items-center justify-between gap-2 rounded bg-slate-50 px-2 py-1">
                          <span className="truncate">{item}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((p) => ({
                                ...p,
                                learningOutcomes: p.learningOutcomes.filter((_, i) => i !== idx),
                              }))
                            }
                            className="text-slate-400 hover:text-red-600"
                          >
                            <X className="size-3" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2 rounded-xl border p-3">
                    <Label className="text-xs font-bold">Prerequisites</Label>
                    <div className="flex gap-1.5">
                      <Input
                        placeholder="Add prerequisite..."
                        value={newPrereq}
                        onChange={(e) => setNewPrereq(e.target.value)}
                        className="h-8 text-xs"
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          if (!newPrereq.trim()) return;
                          setDraft((p) => ({
                            ...p,
                            prerequisites: [...p.prerequisites, newPrereq.trim()],
                          }));
                          setNewPrereq("");
                        }}
                      >
                        Add
                      </Button>
                    </div>
                    <ul className="space-y-1 text-xs">
                      {draft.prerequisites.map((item, idx) => (
                        <li key={idx} className="flex items-center justify-between gap-2 rounded bg-slate-50 px-2 py-1">
                          <span className="truncate">{item}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((p) => ({
                                ...p,
                                prerequisites: p.prerequisites.filter((_, i) => i !== idx),
                              }))
                            }
                            className="text-slate-400 hover:text-red-600"
                          >
                            <X className="size-3" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* TAB 2: CURRICULUM STUDIO (Modules -> Sub-Modules -> YouTube Lessons) */}
          {activeStudioTab === "curriculum" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Left Tree: Modules, Sub-Modules, Lessons */}
              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Curriculum Tree (Modules → Sub-Modules → Lessons)
                  </span>
                  <Button size="sm" onClick={addModule} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                    <FolderPlus className="size-3.5 mr-1.5" /> Add Module
                  </Button>
                </div>

                {draft.modules.map((mod, modIdx) => {
                  const isExpanded = expandedModules[mod.id] ?? true;
                  return (
                    <Card key={mod.id} className="overflow-hidden border-slate-200">
                      {/* Module Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-3 py-2.5 border-b">
                        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedModules((e) => ({ ...e, [mod.id]: !isExpanded }))
                            }
                            className="p-1 rounded hover:bg-slate-200 cursor-pointer"
                          >
                            {isExpanded ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                          </button>
                          <Input
                            value={mod.title}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraft((p) => {
                                const mods = [...p.modules];
                                mods[modIdx] = { ...mods[modIdx], title: val };
                                return { ...p, modules: mods };
                              });
                            }}
                            className="h-8 text-xs font-bold bg-white"
                          />
                        </div>
                        <div className="flex items-center gap-1">
                          <Badge variant="outline" className="text-[10px]">
                            {mod.lessons.length} videos
                          </Badge>
                          <Button size="sm" variant="ghost" onClick={() => moveModule(modIdx, -1)} title="Move Up">
                            <ArrowUp className="size-3.5" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => moveModule(modIdx, 1)} title="Move Down">
                            <ArrowDown className="size-3.5" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => duplicateModule(modIdx)} title="Duplicate">
                            <Copy className="size-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-600"
                            onClick={() => deleteModule(modIdx)}
                            title="Delete Module"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>

                      {isExpanded && (
                        <CardContent className="p-3 space-y-4">
                          {/* Sub-Modules Bar */}
                          <div className="rounded-xl border border-orange-200/70 bg-orange-50/40 p-2.5 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-[#FB4400]">
                                Sub-Modules in this Module ({mod.subModules.length})
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {mod.subModules.map((sub, subIdx) => (
                                <div
                                  key={sub.id}
                                  className="flex items-center gap-1 rounded-lg border border-orange-200 bg-white px-2 py-1 text-xs"
                                >
                                  <input
                                    value={sub.title}
                                    onChange={(e) => renameSubModule(modIdx, subIdx, e.target.value)}
                                    className="w-32 bg-transparent text-xs font-semibold outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => addLesson(modIdx, sub.title)}
                                    className="text-indigo-600 hover:text-indigo-800"
                                    title="Add YouTube lesson to this Sub-Module"
                                  >
                                    <Plus className="size-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteSubModule(modIdx, subIdx)}
                                    className="text-slate-400 hover:text-red-600"
                                    title="Remove Sub-Module"
                                  >
                                    <X className="size-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                            <div className="flex gap-1.5">
                              <Input
                                placeholder="New Sub-Module title (e.g. State & Hooks)"
                                value={newSubTitleMap[mod.id] || ""}
                                onChange={(e) =>
                                  setNewSubTitleMap((m) => ({ ...m, [mod.id]: e.target.value }))
                                }
                                className="h-7 text-xs bg-white"
                              />
                              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => addSubModule(modIdx)}>
                                + Sub-Module
                              </Button>
                            </div>
                          </div>

                          {/* Lessons List */}
                          <div className="space-y-1.5">
                            {mod.lessons.map((les, lesIdx) => {
                              const ytId = extractYouTubeId(les.videoUrl);
                              const isSelected =
                                editingLessonLoc?.modIdx === modIdx &&
                                editingLessonLoc?.lesIdx === lesIdx;
                              return (
                                <div
                                  key={les.id}
                                  onClick={() => setEditingLessonLoc({ modIdx, lesIdx })}
                                  className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-xs cursor-pointer transition ${
                                    isSelected
                                      ? "border-indigo-500 bg-indigo-50/70"
                                      : "border-slate-200 bg-white hover:border-slate-300"
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    {ytId ? (
                                      <img
                                        src={`https://img.youtube.com/vi/${ytId}/default.jpg`}
                                        alt=""
                                        className="h-9 w-14 rounded object-cover border shrink-0"
                                      />
                                    ) : (
                                      <div className="h-9 w-14 rounded bg-slate-100 border flex items-center justify-center text-slate-400 shrink-0">
                                        <Video className="size-4" />
                                      </div>
                                    )}
                                    <div className="min-w-0">
                                      <p className="font-semibold text-slate-900 truncate">{les.title}</p>
                                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground mt-0.5">
                                        {les.subModule && (
                                          <span className="rounded bg-orange-100 text-[#FB4400] px-1.5 py-0.2 font-semibold">
                                            {les.subModule}
                                          </span>
                                        )}
                                        <span>{les.duration}</span>
                                        {ytId ? (
                                          <span className="text-emerald-600 font-semibold flex items-center gap-0.5">
                                            <CheckCircle2 className="size-3" /> YT: {ytId}
                                          </span>
                                        ) : (
                                          <span className="text-amber-600 font-semibold">No YouTube URL</span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-0.5 shrink-0">
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        moveLesson(modIdx, lesIdx, -1);
                                      }}
                                    >
                                      <ArrowUp className="size-3" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        moveLesson(modIdx, lesIdx, 1);
                                      }}
                                    >
                                      <ArrowDown className="size-3" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="text-red-600"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        deleteLesson(modIdx, lesIdx);
                                      }}
                                    >
                                      <Trash2 className="size-3" />
                                    </Button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {/* Module Footer Actions */}
                          <div className="flex flex-wrap gap-2 pt-1">
                            <Button size="sm" variant="outline" onClick={() => addLesson(modIdx)}>
                              <Plus className="size-3.5 mr-1" /> Add YouTube Lesson
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setBulkModuleIdx(modIdx);
                                setBulkSubModule(mod.subModules[0]?.title || "");
                              }}
                            >
                              <ListVideo className="size-3.5 mr-1 text-red-600" /> Bulk Paste YouTube Links
                            </Button>
                          </div>
                        </CardContent>
                      )}
                    </Card>
                  );
                })}
              </div>

              {/* Right Inspector: Active Lesson Editor */}
              <div className="lg:col-span-5 lg:sticky lg:top-20">
                <Card>
                  <CardHeader className="pb-3 border-b">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <Youtube className="size-4 text-red-600" />
                      {activeLesson ? "Lesson & YouTube Link Editor" : "Select a Lesson to Edit"}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4">
                    {activeLesson && editingLessonLoc ? (
                      <div className="space-y-3.5">
                        <div className="space-y-1">
                          <Label className="text-xs font-semibold">Lesson Title *</Label>
                          <Input
                            value={activeLesson.title}
                            onChange={(e) =>
                              updateLesson(editingLessonLoc.modIdx, editingLessonLoc.lesIdx, {
                                title: e.target.value,
                              })
                            }
                          />
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <Label className="text-xs font-semibold">YouTube Video Link *</Label>
                            {extractYouTubeId(activeLesson.videoUrl) && (
                              <button
                                type="button"
                                onClick={() => setPreviewVideoUrl(activeLesson.videoUrl)}
                                className="text-[11px] font-bold text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
                              >
                                <Play className="size-3" /> Preview Video
                              </button>
                            )}
                          </div>
                          <Input
                            placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                            value={activeLesson.videoUrl}
                            onChange={(e) =>
                              updateLesson(editingLessonLoc.modIdx, editingLessonLoc.lesIdx, {
                                videoUrl: e.target.value,
                              })
                            }
                          />
                          {activeLesson.videoUrl && (
                            <div className="text-[11px]">
                              {extractYouTubeId(activeLesson.videoUrl) ? (
                                <span className="text-emerald-600 font-semibold">
                                  ✓ Valid YouTube ID: {extractYouTubeId(activeLesson.videoUrl)}
                                </span>
                              ) : (
                                <span className="text-red-600 font-semibold">
                                  Invalid YouTube URL (supports watch, youtu.be, shorts, live, embed)
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs font-semibold">Sub-Module</Label>
                            <select
                              value={activeLesson.subModule || ""}
                              onChange={(e) =>
                                updateLesson(editingLessonLoc.modIdx, editingLessonLoc.lesIdx, {
                                  subModule: e.target.value,
                                })
                              }
                              className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                            >
                              <option value="">Module Root</option>
                              {(draft.modules[editingLessonLoc.modIdx]?.subModules || []).map((s) => (
                                <option key={s.id} value={s.title}>
                                  {s.title}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs font-semibold">Duration (MM:SS)</Label>
                            <Input
                              placeholder="12:30"
                              value={activeLesson.duration}
                              onChange={(e) =>
                                updateLesson(editingLessonLoc.modIdx, editingLessonLoc.lesIdx, {
                                  duration: e.target.value,
                                })
                              }
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <Label className="text-xs font-semibold">Lesson Summary</Label>
                          <Textarea
                            rows={2}
                            placeholder="What students learn in this video..."
                            value={activeLesson.summary}
                            onChange={(e) =>
                              updateLesson(editingLessonLoc.modIdx, editingLessonLoc.lesIdx, {
                                summary: e.target.value,
                              })
                            }
                          />
                        </div>

                        <div className="space-y-1">
                          <Label className="text-xs font-semibold">Instructor Notes / Code Snippets</Label>
                          <Textarea
                            rows={2}
                            placeholder="Key takeaways or commands..."
                            value={activeLesson.notes}
                            onChange={(e) =>
                              updateLesson(editingLessonLoc.modIdx, editingLessonLoc.lesIdx, {
                                notes: e.target.value,
                              })
                            }
                          />
                        </div>

                        {/* Lesson Resources */}
                        <div className="rounded-xl border p-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold flex items-center gap-1.5">
                              <Link2 className="size-3.5 text-blue-600" />
                              Lesson Resources ({activeLesson.resources.length})
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-7 text-[11px]"
                              onClick={() =>
                                updateLesson(editingLessonLoc.modIdx, editingLessonLoc.lesIdx, {
                                  resources: [
                                    ...activeLesson.resources,
                                    { title: "Source Code / Notes", url: "https://", type: "github" },
                                  ],
                                })
                              }
                            >
                              + Add Resource
                            </Button>
                          </div>
                          {activeLesson.resources.map((res, rIdx) => (
                            <div key={rIdx} className="grid grid-cols-12 gap-1.5 items-center">
                              <Input
                                value={res.title}
                                placeholder="Label"
                                className="col-span-4 h-7 text-[11px]"
                                onChange={(e) => {
                                  const next = [...activeLesson.resources];
                                  next[rIdx] = { ...next[rIdx], title: e.target.value };
                                  updateLesson(editingLessonLoc.modIdx, editingLessonLoc.lesIdx, {
                                    resources: next,
                                  });
                                }}
                              />
                              <Input
                                value={res.url}
                                placeholder="https://..."
                                className="col-span-7 h-7 text-[11px]"
                                onChange={(e) => {
                                  const next = [...activeLesson.resources];
                                  next[rIdx] = { ...next[rIdx], url: e.target.value };
                                  updateLesson(editingLessonLoc.modIdx, editingLessonLoc.lesIdx, {
                                    resources: next,
                                  });
                                }}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateLesson(editingLessonLoc.modIdx, editingLessonLoc.lesIdx, {
                                    resources: activeLesson.resources.filter((_, i) => i !== rIdx),
                                  })
                                }
                                className="col-span-1 text-slate-400 hover:text-red-600 flex justify-center"
                              >
                                <X className="size-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>

                        {/* Optional Lesson Quiz */}
                        <div className="rounded-xl border p-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold flex items-center gap-1.5">
                              <HelpCircle className="size-3.5 text-purple-600" />
                              Lesson Checkpoint Quiz
                            </span>
                            <Switch
                              checked={Boolean(activeLesson.quiz)}
                              onCheckedChange={(enabled) =>
                                updateLesson(editingLessonLoc.modIdx, editingLessonLoc.lesIdx, {
                                  quiz: enabled
                                    ? {
                                        question: "",
                                        options: ["Option A", "Option B", "Option C", "Option D"],
                                        correctIndex: 0,
                                        explanation: "",
                                      }
                                    : undefined,
                                })
                              }
                            />
                          </div>
                          {activeLesson.quiz && (
                            <div className="space-y-2 pt-1">
                              <Input
                                placeholder="Quiz question..."
                                value={activeLesson.quiz.question}
                                onChange={(e) =>
                                  updateLesson(editingLessonLoc.modIdx, editingLessonLoc.lesIdx, {
                                    quiz: { ...activeLesson.quiz!, question: e.target.value },
                                  })
                                }
                                className="h-8 text-xs"
                              />
                              {activeLesson.quiz.options.map((opt, oIdx) => (
                                <div key={oIdx} className="flex items-center gap-2">
                                  <input
                                    type="radio"
                                    name="correctQuizOpt"
                                    checked={activeLesson.quiz!.correctIndex === oIdx}
                                    onChange={() =>
                                      updateLesson(editingLessonLoc.modIdx, editingLessonLoc.lesIdx, {
                                        quiz: { ...activeLesson.quiz!, correctIndex: oIdx },
                                      })
                                    }
                                  />
                                  <Input
                                    value={opt}
                                    onChange={(e) => {
                                      const nextOpts = [...activeLesson.quiz!.options];
                                      nextOpts[oIdx] = e.target.value;
                                      updateLesson(editingLessonLoc.modIdx, editingLessonLoc.lesIdx, {
                                        quiz: { ...activeLesson.quiz!, options: nextOpts },
                                      });
                                    }}
                                    className="h-7 text-xs"
                                  />
                                </div>
                              ))}
                              <Input
                                placeholder="Answer explanation..."
                                value={activeLesson.quiz.explanation}
                                onChange={(e) =>
                                  updateLesson(editingLessonLoc.modIdx, editingLessonLoc.lesIdx, {
                                    quiz: { ...activeLesson.quiz!, explanation: e.target.value },
                                  })
                                }
                                className="h-8 text-xs"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground py-8 text-center">
                        Click any lesson in the Curriculum Tree on the left to edit its YouTube URL, sub-module, quiz, and resources.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* TAB 3: STUDENT PREVIEW */}
          {activeStudioTab === "preview" && (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <Badge variant="outline">{draft.category}</Badge>
                    <CardTitle className="text-xl">{draft.title || "Untitled Course"}</CardTitle>
                    <CardDescription>{draft.subtitle || draft.description}</CardDescription>
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground pt-1">
                      <span>Level: {draft.level}</span>
                      <span>• {stats.totalModules} Modules</span>
                      <span>• {stats.totalSubModules} Sub-Modules</span>
                      <span>• {stats.totalLessons} YouTube Videos</span>
                      <span>• {stats.totalDuration}</span>
                      <span className="font-bold text-[#FB4400]">
                        • {draft.isFree ? "Free" : `₹${draft.price}`}
                      </span>
                    </div>
                  </div>
                  {draft.thumbnail && (
                    <img
                      src={draft.thumbnail}
                      alt="Preview"
                      className="h-28 w-48 rounded-xl border object-cover"
                    />
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {draft.modules.map((m) => (
                  <div key={m.id} className="rounded-xl border overflow-hidden">
                    <div className="bg-slate-50 px-4 py-2.5 text-xs font-bold flex justify-between">
                      <span>{m.title}</span>
                      <span className="text-muted-foreground">{m.lessons.length} videos</span>
                    </div>
                    <div className="divide-y">
                      {m.lessons.map((l, idx) => {
                        const prevSub = idx > 0 ? m.lessons[idx - 1].subModule : "";
                        return (
                          <div key={l.id}>
                            {l.subModule && l.subModule !== prevSub && (
                              <div className="bg-orange-50/70 px-4 py-1.5 text-[11px] font-bold uppercase text-[#FB4400]">
                                Sub-Module: {l.subModule}
                              </div>
                            )}
                            <div className="flex items-center justify-between px-4 py-2 text-xs">
                              <span className="flex items-center gap-2">
                                <Play className="size-3.5 text-[#FB4400]" />
                                {l.title}
                              </span>
                              <span className="font-mono text-muted-foreground">{l.duration}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
