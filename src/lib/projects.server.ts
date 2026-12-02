import crypto from "crypto";
import { dbQuery, withTransaction } from "./db.server";
import { getAuthenticatedUserFromTanstackRequest, type MysqlUser } from "./mysql-auth.server";
import {
  DEFAULT_PASSING_SCORE,
  DEFAULT_PROJECT_EVAL_CRITERIA,
  DEFAULT_SKILL_PASSING_SCORE,
  ensureProjectsSchemaMigrated,
  type EvaluationCriterionConfig,
} from "./projects-schema.server";
import { PROJECT_DOMAINS_SEED, generate51ProjectChallenges } from "./projects-seed.server";
import {
  generateProjectCertId,
  generateSkillCertId,
  getPublicSiteUrl,
} from "./constants";

const PROJECT_ADMIN_ROLES = new Set(["admin", "super_admin"]);
const PROJECT_REVIEWER_ROLES = new Set(["admin", "super_admin", "mentor", "finance_admin"]);

// In-memory per-user sliding-window rate limiter for project actions
const projectActionRateMap = new Map<string, number[]>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): void {
  const now = Date.now();
  const prev = (projectActionRateMap.get(key) || []).filter((ts) => now - ts < windowMs);
  if (prev.length >= maxRequests) {
    throw new Error("Too many requests. Please wait a few minutes before trying again.");
  }
  prev.push(now);
  projectActionRateMap.set(key, prev);
}

function safeStr(val: unknown, maxLen = 5000): string {
  return String(val ?? "")
    .replace(/\u0000/g, "")
    .trim()
    .slice(0, maxLen);
}

function parseJsonArr<T = any>(raw: unknown, fallback: T[] = []): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function validateOptionalHttpUrl(raw: unknown, label: string): string | null {
  const s = safeStr(raw, 1000);
  if (!s) return null;
  const normalized = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error(`${label} must use http:// or https://`);
    }
    return parsed.toString();
  } catch {
    throw new Error(`Invalid URL format for ${label}.`);
  }
}

export function isDesignDomainSlug(slug?: string | null, industry?: string | null): boolean {
  const norm = `${slug || ""} ${industry || ""}`.toLowerCase();
  return norm.includes("uiux") || norm.includes("ui/ux") || norm.includes("graphic");
}

export function isLiveUrlMandatoryProjectDomain(slug?: string | null, industry?: string | null): boolean {
  const norm = `${slug || ""} ${industry || ""}`.toLowerCase().replace(/[^a-z0-9]/g, "");
  return (
    norm.includes("fullstack") ||
    norm.includes("mern") ||
    norm.includes("mean") ||
    norm.includes("uiux") ||
    norm.includes("mobile") ||
    norm.includes("flutter") ||
    norm.includes("android") ||
    norm.includes("reactnative")
  );
}

async function requireAuthenticatedStudent(): Promise<MysqlUser> {
  await ensureProjectsSchemaMigrated();
  const user = await getAuthenticatedUserFromTanstackRequest();
  if (!user) {
    throw new Error("Unauthorized: Please sign in to continue.");
  }
  return user;
}

async function requireProjectReviewer(): Promise<MysqlUser> {
  await ensureProjectsSchemaMigrated();
  const user = await getAuthenticatedUserFromTanstackRequest();
  if (!user) {
    throw new Error("Unauthorized: Sign in required.");
  }
  const roleRes = await dbQuery<{ role: string; email: string }>(
    `SELECT u.email, r.role FROM users u LEFT JOIN user_roles r ON r.user_id = u.id WHERE u.id = ? LIMIT 1`,
    [user.id]
  );
  const row = roleRes.rows[0];
  const role = String(row?.role || user.app_metadata?.role || "user").toLowerCase();
  const isRootAdmin = String(row?.email || user.email || "").toLowerCase() === "hariharan@skyrovix.com";
  if (!isRootAdmin && !PROJECT_REVIEWER_ROLES.has(role)) {
    throw new Error("Forbidden: Reviewer or Administrator privileges required.");
  }
  return user;
}

async function requireProjectAdmin(): Promise<MysqlUser> {
  const user = await requireProjectReviewer();
  const roleRes = await dbQuery<{ role: string; email: string }>(
    `SELECT u.email, r.role FROM users u LEFT JOIN user_roles r ON r.user_id = u.id WHERE u.id = ? LIMIT 1`,
    [user.id]
  );
  const row = roleRes.rows[0];
  const role = String(row?.role || user.app_metadata?.role || "user").toLowerCase();
  const isRootAdmin = String(row?.email || user.email || "").toLowerCase() === "hariharan@skyrovix.com";
  if (!isRootAdmin && !PROJECT_ADMIN_ROLES.has(role)) {
    throw new Error("Forbidden: Administrator privileges required.");
  }
  return user;
}

async function emitNotification(
  executor: { query: (sql: string, params?: any[]) => Promise<any> },
  params: {
    userId: string | null;
    audience: "student" | "admin";
    projectId?: string | null;
    submissionId?: string | null;
    title: string;
    message: string;
    notifType: string;
    link?: string;
  }
) {
  const pnId = crypto.randomUUID();
  await executor.query(
    `INSERT INTO project_notifications
     (id, user_id, audience, project_id, submission_id, title, message, notif_type, link, is_read, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NOW())`,
    [
      pnId,
      params.userId,
      params.audience,
      params.projectId || null,
      params.submissionId || null,
      params.title,
      params.message,
      params.notifType,
      params.link || "/dashboard?tab=projects",
    ]
  );

  if (params.audience === "student" && params.userId) {
    await executor
      .query(
        `INSERT INTO user_notifications (id, user_id, title, message, type, is_read, link, created_at)
         VALUES (?, ?, ?, ?, ?, 0, ?, NOW())`,
        [
          crypto.randomUUID(),
          params.userId,
          params.title,
          params.message,
          params.notifType,
          params.link || "/dashboard?tab=projects",
        ]
      )
      .catch(() => {});
  }

  if (params.audience === "admin") {
    const adminsRes = await dbQuery<{ id: string }>(
      `SELECT DISTINCT u.id FROM users u
       LEFT JOIN user_roles r ON r.user_id = u.id
       WHERE LOWER(u.email) = 'hariharan@skyrovix.com' OR r.role IN ('admin', 'super_admin', 'mentor')`
    ).catch(() => ({ rows: [] as { id: string }[] }));
    for (const adm of adminsRes.rows || []) {
      await executor
        .query(
          `INSERT INTO user_notifications (id, user_id, title, message, type, is_read, link, created_at)
           VALUES (?, ?, ?, ?, ?, 0, ?, NOW())`,
          [
            crypto.randomUUID(),
            adm.id,
            params.title,
            params.message,
            params.notifType,
            params.link || "/admin",
          ]
        )
        .catch(() => {});
    }
  }
}

async function writeAuditLog(
  executor: { query: (sql: string, params?: any[]) => Promise<any> },
  actor: MysqlUser,
  action: string,
  resource: string,
  details: string
) {
  await executor
    .query(
      `INSERT INTO audit_logs (id, user_id, action, table_name, record_id, details, created_at)
       VALUES (?, ?, ?, ?, ?, ?, NOW())`,
      [crypto.randomUUID(), actor.id, action, "projects", resource, details]
    )
    .catch(() => {});
}

function hydrateChallengeRow(row: any) {
  const criteria = parseJsonArr<EvaluationCriterionConfig>(
    row.evaluation_criteria_json,
    DEFAULT_PROJECT_EVAL_CRITERIA
  );
  return {
    id: row.id,
    project_id: row.project_id,
    domain_id: row.domain_id || null,
    domain_slug: row.domain_slug || "fullstack",
    domain_name: row.domain_name || row.industry || "Full Stack Development",
    title: row.title,
    industry: row.industry || row.domain_name || "Full Stack Development",
    difficulty: String(row.difficulty || "intermediate").toLowerCase(),
    estimated_duration: row.estimated_duration || `${Math.max(2, Math.ceil((row.min_duration || 14) / 7))} Weeks`,
    summary: row.summary || row.business_background || "",
    business_background: row.business_background || row.summary || "",
    problem_statement: row.problem_statement || "",
    objectives: parseJsonArr<string>(row.objectives_json, [
      "Architect a clean modular solution solving the core industry problem.",
      "Follow engineering best practices, security checks, and clean UI/documentation.",
    ]),
    required_features: parseJsonArr<string>(row.business_requirements, parseJsonArr<string>(row.functional_requirements)),
    optional_features: parseJsonArr<string>(row.optional_features_json, []),
    technical_requirements: parseJsonArr<string>(row.technical_requirements),
    guidelines: parseJsonArr<string>(row.guidelines_json, [
      "Follow clean folder structure and documented setup instructions.",
      "Ensure live preview or repository is accessible to reviewers without login blockers.",
    ]),
    submission_requirements: parseJsonArr<string>(
      row.submission_requirements_json,
      parseJsonArr<string>(row.expected_deliverables)
    ),
    evaluation_criteria: criteria.length > 0 ? criteria : DEFAULT_PROJECT_EVAL_CRITERIA,
    technologies: parseJsonArr<string>(row.technologies),
    resources: parseJsonArr<{ name: string; url: string }>(row.resources),
    passing_score: Number(row.passing_score || DEFAULT_PASSING_SCORE),
    skill_assessment_min_score: Number(row.skill_assessment_min_score || DEFAULT_SKILL_PASSING_SCORE),
    is_published: Boolean(row.is_published),
    is_archived: Boolean(row.is_archived),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

// ─── Public Catalog & Details ────────────────────────────────

function buildSeededCatalogFallback() {
  const seeded = generate51ProjectChallenges();
  const counts = new Map<string, number>();
  for (const p of seeded) {
    counts.set(p.domainSlug, (counts.get(p.domainSlug) || 0) + 1);
  }
  const domains = PROJECT_DOMAINS_SEED.map((d) => ({
    id: `seed-dom-${d.slug}`,
    slug: d.slug,
    name: d.name,
    description: d.description,
    icon: d.icon,
    accent_color: d.accentColor,
    display_order: d.displayOrder,
    is_active: 1,
    project_count: counts.get(d.slug) || 0,
  }));
  const projects = seeded.map((p) => ({
    id: p.projectId,
    project_id: p.projectId,
    domain_id: `seed-dom-${p.domainSlug}`,
    domain_slug: p.domainSlug,
    domain_name: p.industry,
    title: p.title,
    industry: p.industry,
    difficulty: p.difficulty,
    estimated_duration: p.estimatedDuration,
    summary: p.summary,
    business_background: p.businessBackground,
    problem_statement: p.problemStatement,
    objectives: p.objectives,
    required_features: p.requiredFeatures,
    optional_features: p.optionalFeatures,
    technical_requirements: p.technicalRequirements,
    guidelines: p.guidelines,
    submission_requirements: p.submissionRequirements,
    evaluation_criteria: DEFAULT_PROJECT_EVAL_CRITERIA,
    technologies: p.technologies,
    resources: [] as Array<{ name: string; url: string }>,
    passing_score: p.passingScore ?? DEFAULT_PASSING_SCORE,
    skill_assessment_min_score: p.skillAssessmentMinScore ?? DEFAULT_SKILL_PASSING_SCORE,
    is_published: true,
    is_archived: false,
  }));
  return { domains, projects };
}

export async function listProjectCatalogServer(filters?: {
  domain?: string;
  difficulty?: string;
  search?: string;
  tech?: string;
}) {
  let domains: any[] = [];
  let projects: any[] = [];
  let enrollmentsByProject: Record<string, string> = {};

  try {
    await ensureProjectsSchemaMigrated();
    const user = await getAuthenticatedUserFromTanstackRequest().catch(() => null);

    const domainsRes = await dbQuery(
      `SELECT d.*, COUNT(DISTINCT c.id) AS project_count
       FROM project_domains d
       LEFT JOIN project_challenges c ON c.domain_slug = d.slug AND c.is_published = 1 AND COALESCE(c.is_archived, 0) = 0
       WHERE d.is_active = 1
       GROUP BY d.id
       ORDER BY d.display_order ASC, d.name ASC`
    );

    const projectsRes = await dbQuery(
      `SELECT c.*, d.name AS domain_name
       FROM project_challenges c
       LEFT JOIN project_domains d ON d.slug = c.domain_slug
       WHERE c.is_published = 1 AND COALESCE(c.is_archived, 0) = 0
       ORDER BY d.display_order ASC, FIELD(LOWER(c.difficulty), 'beginner', 'intermediate', 'advanced', 'expert'), c.created_at DESC`
    );

    domains = domainsRes.rows || [];
    projects = (projectsRes.rows || []).map(hydrateChallengeRow);

    if (user) {
      const enrRes = await dbQuery<{ project_id: string; status: string }>(
        "SELECT project_id, status FROM project_enrollments WHERE user_id = ?",
        [user.id]
      );
      for (const r of enrRes.rows || []) {
        enrollmentsByProject[r.project_id] = r.status;
      }
    }
  } catch {
    const fallback = buildSeededCatalogFallback();
    domains = fallback.domains;
    projects = fallback.projects;
  }

  if (projects.length === 0) {
    const fallback = buildSeededCatalogFallback();
    if (domains.length === 0) domains = fallback.domains;
    projects = fallback.projects;
  }

  if (filters?.domain && filters.domain !== "all") {
    const dom = filters.domain.toLowerCase();
    projects = projects.filter(
      (p) => p.domain_slug.toLowerCase() === dom || p.industry.toLowerCase() === dom
    );
  }
  if (filters?.difficulty && filters.difficulty !== "all") {
    const diff = filters.difficulty.toLowerCase();
    projects = projects.filter((p) => p.difficulty === diff);
  }
  if (filters?.tech && filters.tech !== "all") {
    const tq = filters.tech.toLowerCase();
    projects = projects.filter((p) => p.technologies.some((t: string) => t.toLowerCase().includes(tq)));
  }
  if (filters?.search && filters.search.trim()) {
    const q = filters.search.toLowerCase().trim();
    projects = projects.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.domain_name.toLowerCase().includes(q) ||
        p.project_id.toLowerCase().includes(q) ||
        p.technologies.some((t: string) => t.toLowerCase().includes(q))
    );
  }

  return {
    domains,
    projects,
    enrollmentsByProject,
  };
}

export async function getProjectDetailServer(idOrCode: string) {
  try {
    await ensureProjectsSchemaMigrated();
    const user = await getAuthenticatedUserFromTanstackRequest().catch(() => null);

    const projRes = await dbQuery(
      `SELECT c.*, d.name AS domain_name
       FROM project_challenges c
       LEFT JOIN project_domains d ON d.slug = c.domain_slug
       WHERE c.id = ? OR c.project_id = ?
       LIMIT 1`,
      [idOrCode, idOrCode]
    );

    if (!projRes.rows || projRes.rows.length === 0) {
      const fallback = buildSeededCatalogFallback();
      const matched = fallback.projects.find((p) => p.id === idOrCode || p.project_id === idOrCode) || null;
      return { project: matched, enrollment: null, submission: null, files: [], history: [], evaluation: null, evaluationScores: [], certificates: [] };
    }

    const project = hydrateChallengeRow(projRes.rows[0]);

    if (!user) {
      return { project, enrollment: null, submission: null, files: [], history: [], evaluation: null, evaluationScores: [], certificates: [] };
    }

    const enrRes = await dbQuery(
      "SELECT * FROM project_enrollments WHERE project_id = ? AND user_id = ? LIMIT 1",
      [project.id, user.id]
    );
    const enrollment = enrRes.rows[0] || null;

    const subRes = await dbQuery(
      "SELECT * FROM project_submissions WHERE project_id = ? AND user_id = ? ORDER BY updated_at DESC LIMIT 1",
      [project.id, user.id]
    );
    const rawSub = subRes.rows[0] || null;
    const submission = rawSub
      ? {
          ...rawSub,
          technologies_used: parseJsonArr<string>(rawSub.technologies_used),
          screenshots_json: parseJsonArr<string>(rawSub.screenshots_json),
        }
      : null;

    let files: any[] = [];
    let history: any[] = [];
    let evaluation: any = null;
    let evaluationScores: any[] = [];
    let certificates: any[] = [];

    if (submission) {
      const [filesRes, histRes, evalRes, scoreRes, certRes] = await Promise.all([
        dbQuery("SELECT * FROM project_submission_files WHERE submission_id = ? ORDER BY created_at DESC", [submission.id]),
        dbQuery("SELECT * FROM project_submission_history WHERE submission_id = ? ORDER BY created_at DESC", [submission.id]),
        dbQuery("SELECT * FROM project_evaluations WHERE submission_id = ? ORDER BY created_at DESC LIMIT 1", [submission.id]),
        dbQuery("SELECT * FROM project_evaluation_scores WHERE submission_id = ? ORDER BY created_at ASC", [submission.id]),
        dbQuery("SELECT * FROM project_certificates WHERE submission_id = ? AND user_id = ? ORDER BY issued_at ASC", [submission.id, user.id]),
      ]);
      files = filesRes.rows || [];
      history = histRes.rows || [];
      evaluation = evalRes.rows[0]
        ? {
            ...evalRes.rows[0],
            evaluated_skills: parseJsonArr<string>(evalRes.rows[0].evaluated_skills_json),
          }
        : null;
      evaluationScores = scoreRes.rows || [];
      certificates = (certRes.rows || []).map((c: any) => ({
        ...c,
        technologies: parseJsonArr<string>(c.technologies),
        evaluated_skills: parseJsonArr<string>(c.evaluated_skills),
        is_revoked: Boolean(c.is_revoked),
      }));
    }

    return {
      project,
      enrollment,
      submission,
      files,
      history,
      evaluation,
      evaluationScores,
      certificates,
    };
  } catch {
    const fallback = buildSeededCatalogFallback();
    const matched = fallback.projects.find((p) => p.id === idOrCode || p.project_id === idOrCode) || null;
    return { project: matched, enrollment: null, submission: null, files: [], history: [], evaluation: null, evaluationScores: [], certificates: [] };
  }
}

// ─── Student Actions ─────────────────────────────────────────

export async function enrollInProjectServer(projectId: string) {
  const user = await requireAuthenticatedStudent();
  checkRateLimit(`enroll:${user.id}`, 25, 15 * 60 * 1000);

  const projRes = await dbQuery(
    `SELECT c.id, c.title, c.domain_slug, d.name AS domain_name
     FROM project_challenges c
     LEFT JOIN project_domains d ON d.slug = c.domain_slug
     WHERE (c.id = ? OR c.project_id = ?) AND c.is_published = 1 AND COALESCE(c.is_archived, 0) = 0
     LIMIT 1`,
    [projectId, projectId]
  );
  if (!projRes.rows || projRes.rows.length === 0) {
    throw new Error("Project challenge not found or is currently unavailable.");
  }
  const proj = projRes.rows[0];

  const existing = await dbQuery<any>(
    "SELECT * FROM project_enrollments WHERE user_id = ? AND project_id = ? LIMIT 1",
    [user.id, proj.id]
  );
  if (existing.rows.length > 0) {
    return { enrollment: existing.rows[0], alreadyEnrolled: true };
  }

  const enrollmentId = crypto.randomUUID();
  await withTransaction(async (tx) => {
    await tx.query(
      `INSERT INTO project_enrollments
       (id, project_id, user_id, status, progress_percent, enrolled_at, started_at, updated_at)
       VALUES (?, ?, ?, 'in_progress', 20, NOW(), NOW(), NOW())`,
      [enrollmentId, proj.id, user.id]
    );

    await emitNotification(tx, {
      userId: user.id,
      audience: "student",
      projectId: proj.id,
      title: "Project Enrollment Successful",
      message: `You started "${proj.title}". Build your solution and submit it for 100-mark review from My Projects.`,
      notifType: "enrollment_success",
      link: `/projects/${proj.id}`,
    });

    await writeAuditLog(tx, user, "project_enrolled", proj.id, `Enrolled in project ${proj.title}`);
  });

  const saved = await dbQuery("SELECT * FROM project_enrollments WHERE id = ? LIMIT 1", [enrollmentId]);
  return { enrollment: saved.rows[0], alreadyEnrolled: false };
}

export async function getMyProjectsDashboardServer() {
  const user = await requireAuthenticatedStudent();

  const enrRes = await dbQuery(
    `SELECT e.*, c.project_id AS project_code, c.title AS challenge_title, c.domain_slug,
            c.industry, c.difficulty, c.estimated_duration, c.technologies, c.passing_score, c.skill_assessment_min_score,
            d.name AS domain_name
     FROM project_enrollments e
     INNER JOIN project_challenges c ON c.id = e.project_id
     LEFT JOIN project_domains d ON d.slug = c.domain_slug
     WHERE e.user_id = ?
     ORDER BY e.updated_at DESC`,
    [user.id]
  );

  const subsRes = await dbQuery(
    "SELECT * FROM project_submissions WHERE user_id = ? ORDER BY updated_at DESC",
    [user.id]
  );
  const evalsRes = await dbQuery(
    `SELECT pe.* FROM project_evaluations pe
     INNER JOIN project_submissions ps ON ps.id = pe.submission_id
     WHERE ps.user_id = ?`,
    [user.id]
  );
  const scoresRes = await dbQuery(
    `SELECT s.* FROM project_evaluation_scores s
     INNER JOIN project_submissions ps ON ps.id = s.submission_id
     WHERE ps.user_id = ?`,
    [user.id]
  );
  const certsRes = await dbQuery(
    "SELECT * FROM project_certificates WHERE user_id = ? ORDER BY issued_at DESC",
    [user.id]
  );
  const filesRes = await dbQuery(
    "SELECT * FROM project_submission_files WHERE user_id = ? ORDER BY created_at DESC",
    [user.id]
  );
  const histRes = await dbQuery(
    "SELECT * FROM project_submission_history WHERE user_id = ? ORDER BY created_at DESC",
    [user.id]
  );
  const notifRes = await dbQuery(
    "SELECT * FROM project_notifications WHERE user_id = ? AND audience = 'student' ORDER BY created_at DESC LIMIT 30",
    [user.id]
  );

  const subByProject = new Map<string, any>();
  for (const s of subsRes.rows || []) {
    if (!subByProject.has(s.project_id)) {
      subByProject.set(s.project_id, {
        ...s,
        technologies_used: parseJsonArr<string>(s.technologies_used),
        screenshots_json: parseJsonArr<string>(s.screenshots_json),
      });
    }
  }
  const evalBySub = new Map<string, any>();
  for (const e of evalsRes.rows || []) {
    evalBySub.set(e.submission_id, {
      ...e,
      evaluated_skills: parseJsonArr<string>(e.evaluated_skills_json),
    });
  }
  const scoresBySub = new Map<string, any[]>();
  for (const sc of scoresRes.rows || []) {
    const arr = scoresBySub.get(sc.submission_id) || [];
    arr.push(sc);
    scoresBySub.set(sc.submission_id, arr);
  }
  const certsBySub = new Map<string, any[]>();
  for (const c of certsRes.rows || []) {
    const formatted = {
      ...c,
      technologies: parseJsonArr<string>(c.technologies),
      evaluated_skills: parseJsonArr<string>(c.evaluated_skills),
      is_revoked: Boolean(c.is_revoked),
    };
    const arr = certsBySub.get(c.submission_id) || [];
    arr.push(formatted);
    certsBySub.set(c.submission_id, arr);
  }
  const filesBySub = new Map<string, any[]>();
  for (const f of filesRes.rows || []) {
    const arr = filesBySub.get(f.submission_id) || [];
    arr.push(f);
    filesBySub.set(f.submission_id, arr);
  }
  const histBySub = new Map<string, any[]>();
  for (const h of histRes.rows || []) {
    const arr = histBySub.get(h.submission_id) || [];
    arr.push(h);
    histBySub.set(h.submission_id, arr);
  }

  const items = (enrRes.rows || []).map((e: any) => {
    const submission = subByProject.get(e.project_id) || null;
    const subId = submission?.id || "";
    const certs = subId ? certsBySub.get(subId) || [] : [];
    const completionCert = certs.find((c) => c.certificate_type !== "skill_achievement") || null;
    const skillCert = certs.find((c) => c.certificate_type === "skill_achievement") || null;
    const evaluation = subId ? evalBySub.get(subId) || null : null;
    const status = String(e.status || submission?.status || "in_progress").toLowerCase();

    return {
      enrollmentId: e.id,
      projectId: e.project_id,
      projectCode: e.project_code,
      title: e.challenge_title,
      domainSlug: e.domain_slug || "fullstack",
      domainName: e.domain_name || e.industry || "Full Stack Development",
      difficulty: String(e.difficulty || "intermediate").toLowerCase(),
      estimatedDuration: e.estimated_duration || "2-4 Weeks",
      technologies: parseJsonArr<string>(e.technologies),
      passingScore: Number(e.passing_score || DEFAULT_PASSING_SCORE),
      skillAssessmentMinScore: Number(e.skill_assessment_min_score || DEFAULT_SKILL_PASSING_SCORE),
      status,
      progressPercent: Number(e.progress_percent || 20),
      enrolledAt: e.enrolled_at,
      submittedAt: e.submitted_at || submission?.submitted_at || null,
      submission,
      files: subId ? filesBySub.get(subId) || [] : [],
      history: subId ? histBySub.get(subId) || [] : [],
      evaluation,
      scores: subId ? scoresBySub.get(subId) || [] : [],
      completionCert,
      skillCert,
    };
  });

  const activeCerts = (certsRes.rows || []).filter((c: any) => !c.is_revoked);
  const stats = {
    totalProjects: items.length,
    inProgress: items.filter((i) => i.status === "in_progress" || i.status === "not_started").length,
    submitted: items.filter((i) => i.status === "submitted").length,
    underReview: items.filter((i) => i.status === "under_review").length,
    revisionRequired: items.filter((i) => i.status === "revision_required").length,
    approved: items.filter((i) => i.status === "approved").length,
    rejected: items.filter((i) => i.status === "rejected").length,
    certificatesEarned: activeCerts.length,
  };

  return {
    stats,
    items,
    notifications: notifRes.rows || [],
  };
}

export interface SubmitProjectInput {
  projectId: string;
  projectTitle: string;
  projectDescription: string;
  technologiesUsed: string[];
  githubUrl?: string;
  demoUrl?: string;
  docUrl?: string;
  videoUrl?: string;
  figmaUrl?: string;
  portfolioUrl?: string;
  screenshots?: string[];
  notes?: string;
  uploadedFiles?: Array<{
    fileType: "documentation" | "screenshot" | "asset";
    fileName: string;
    fileUrl: string;
    fileSize?: number;
  }>;
}

export async function submitProjectWorkServer(input: SubmitProjectInput) {
  const user = await requireAuthenticatedStudent();
  checkRateLimit(`submit:${user.id}`, 15, 15 * 60 * 1000);

  const projRes = await dbQuery(
    `SELECT c.id, c.title, c.domain_slug, c.industry
     FROM project_challenges c
     WHERE (c.id = ? OR c.project_id = ?) AND COALESCE(c.is_archived, 0) = 0
     LIMIT 1`,
    [input.projectId, input.projectId]
  );
  if (!projRes.rows || projRes.rows.length === 0) {
    throw new Error("Project challenge not found.");
  }
  const project = projRes.rows[0];

  const projectTitle = safeStr(input.projectTitle, 220);
  const projectDescription = safeStr(input.projectDescription, 4000);
  if (projectTitle.length < 3) {
    throw new Error("Project title must be at least 3 characters.");
  }
  if (projectDescription.length < 15) {
    throw new Error("Please provide a project description (at least 15 characters).");
  }

  const techs = (input.technologiesUsed || [])
    .map((t) => safeStr(t, 60))
    .filter(Boolean)
    .slice(0, 25);
  if (techs.length === 0) {
    throw new Error("Please specify at least one technology used.");
  }

  const githubUrl = validateOptionalHttpUrl(input.githubUrl, "GitHub Repository URL");
  const demoUrl = validateOptionalHttpUrl(input.demoUrl, "Live Deployment URL");
  const docUrl = validateOptionalHttpUrl(input.docUrl, "Documentation URL");
  const videoUrl = validateOptionalHttpUrl(input.videoUrl, "Demo Video URL");
  const figmaUrl = validateOptionalHttpUrl(input.figmaUrl, "Figma URL");
  const portfolioUrl = validateOptionalHttpUrl(input.portfolioUrl, "Portfolio URL");
  const notes = safeStr(input.notes, 3000) || null;
  const screenshots = (input.screenshots || [])
    .map((s) => safeStr(s, 600))
    .filter(Boolean)
    .slice(0, 10);

  const isDesign = isDesignDomainSlug(project.domain_slug, project.industry);
  const needsLiveUrl = isLiveUrlMandatoryProjectDomain(project.domain_slug, project.industry);

  if (isDesign) {
    if (!figmaUrl && !portfolioUrl && !demoUrl) {
      throw new Error("For UI/UX & Graphic Design projects, please provide a Figma URL, Portfolio URL, or Live Showcase link.");
    }
    if (String(project.domain_slug || "").toLowerCase().includes("uiux") && !demoUrl && !figmaUrl) {
      throw new Error("Live prototype / Figma URL is compulsory for UI/UX Design projects.");
    }
  } else {
    if (!githubUrl || !githubUrl.toLowerCase().includes("github.com")) {
      throw new Error("Please provide a valid GitHub repository URL (https://github.com/...).");
    }
    if (needsLiveUrl && !demoUrl) {
      throw new Error("Live deployment URL is compulsory for this engineering domain.");
    }
  }

  const studentName = user.user_metadata?.full_name || user.email.split("@")[0];

  const result = await withTransaction(async (tx) => {
    const enrRes = await tx.query(
      "SELECT * FROM project_enrollments WHERE user_id = ? AND project_id = ? LIMIT 1",
      [user.id, project.id]
    );
    let enrollmentId = enrRes.rows?.[0]?.id;
    let prevEnrollStatus = enrRes.rows?.[0]?.status || "not_started";

    if (!enrollmentId) {
      enrollmentId = crypto.randomUUID();
      await tx.query(
        `INSERT INTO project_enrollments
         (id, project_id, user_id, status, progress_percent, enrolled_at, started_at, submitted_at, updated_at)
         VALUES (?, ?, ?, 'submitted', 80, NOW(), NOW(), NOW(), NOW())`,
        [enrollmentId, project.id, user.id]
      );
    } else if (prevEnrollStatus === "approved") {
      throw new Error("This project submission is already approved.");
    } else {
      await tx.query(
        `UPDATE project_enrollments
         SET status = 'submitted', progress_percent = 80, submitted_at = NOW(), updated_at = NOW()
         WHERE id = ?`,
        [enrollmentId]
      );
    }

    const subRes = await tx.query(
      "SELECT * FROM project_submissions WHERE user_id = ? AND project_id = ? ORDER BY updated_at DESC LIMIT 1",
      [user.id, project.id]
    );
    const existingSub = subRes.rows?.[0];
    let submissionId = existingSub?.id;
    const isResubmission = Boolean(
      existingSub &&
        existingSub.github_url !== "pending_submission" &&
        ["submitted", "under_review", "revision_required", "rejected", "pending"].includes(existingSub.status)
    );
    const nextRevisionCount = existingSub
      ? Number(existingSub.revision_count || 0) + (isResubmission ? 1 : 0)
      : 0;

    if (!submissionId) {
      submissionId = crypto.randomUUID();
      await tx.query(
        `INSERT INTO project_submissions (
          id, project_id, enrollment_id, user_id, project_title, project_description,
          technologies_used, github_url, demo_url, doc_url, video_url, figma_url,
          portfolio_url, screenshots_json, notes, status, revision_count,
          submitted_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted', 0, NOW(), NOW(3), NOW(3))`,
        [
          submissionId,
          project.id,
          enrollmentId,
          user.id,
          projectTitle,
          projectDescription,
          JSON.stringify(techs),
          githubUrl,
          demoUrl,
          docUrl,
          videoUrl,
          figmaUrl,
          portfolioUrl,
          JSON.stringify(screenshots),
          notes,
        ]
      );
    } else {
      await tx.query(
        `UPDATE project_submissions
         SET enrollment_id = ?, project_title = ?, project_description = ?, technologies_used = ?,
             github_url = ?, demo_url = ?, doc_url = ?, video_url = ?, figma_url = ?,
             portfolio_url = ?, screenshots_json = ?, notes = ?, status = 'submitted',
             revision_count = ?, submitted_at = NOW(), updated_at = NOW(3)
         WHERE id = ? AND user_id = ?`,
        [
          enrollmentId,
          projectTitle,
          projectDescription,
          JSON.stringify(techs),
          githubUrl,
          demoUrl,
          docUrl,
          videoUrl,
          figmaUrl,
          portfolioUrl,
          JSON.stringify(screenshots),
          notes,
          nextRevisionCount,
          submissionId,
          user.id,
        ]
      );
    }

    for (const f of input.uploadedFiles || []) {
      const fUrl = safeStr(f.fileUrl, 1000);
      const fName = safeStr(f.fileName, 240);
      if (!fUrl || !fName) continue;
      await tx.query(
        `INSERT INTO project_submission_files (id, submission_id, user_id, file_type, file_name, file_url, file_size, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
        [crypto.randomUUID(), submissionId, user.id, f.fileType, fName, fUrl, Number(f.fileSize || 0)]
      );
    }

    await tx.query(
      `INSERT INTO project_submission_history
       (id, submission_id, project_id, user_id, action, previous_status, new_status, notes, payload_snapshot, changed_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'submitted', ?, ?, ?, NOW())`,
      [
        crypto.randomUUID(),
        submissionId,
        project.id,
        user.id,
        isResubmission ? "resubmitted" : "submitted",
        existingSub?.status || prevEnrollStatus,
        notes || (isResubmission ? `Resubmission #${nextRevisionCount}` : "Initial project submission"),
        JSON.stringify({ projectTitle, githubUrl, demoUrl, figmaUrl, portfolioUrl, docUrl, technologiesUsed: techs }),
        user.id,
      ]
    );

    await emitNotification(tx, {
      userId: user.id,
      audience: "student",
      projectId: project.id,
      submissionId,
      title: isResubmission ? "Project Resubmission Received" : "Project Submission Received",
      message: `Your solution "${projectTitle}" for "${project.title}" has been queued for mentor evaluation.`,
      notifType: "submission_received",
      link: `/dashboard?tab=projects`,
    });

    await emitNotification(tx, {
      userId: null,
      audience: "admin",
      projectId: project.id,
      submissionId,
      title: isResubmission ? "Project Resubmitted for Review" : "New Project Submission",
      message: `${studentName} submitted "${projectTitle}" (${project.title}). Pending 100-mark review.`,
      notifType: isResubmission ? "project_resubmission" : "new_project_submission",
      link: `/admin`,
    });

    await writeAuditLog(
      tx,
      user,
      isResubmission ? "project_resubmitted" : "project_submitted",
      submissionId,
      `${studentName} submitted ${projectTitle}`
    );

    return { submissionId, isResubmission, revisionCount: nextRevisionCount };
  });

  return { success: true, ...result };
}

export async function markProjectNotificationsReadServer(ids?: string[]) {
  const user = await requireAuthenticatedStudent();
  if (ids && ids.length > 0) {
    const placeholders = ids.map(() => "?").join(", ");
    await dbQuery(
      `UPDATE project_notifications SET is_read = 1 WHERE user_id = ? AND id IN (${placeholders})`,
      [user.id, ...ids]
    );
  } else {
    await dbQuery("UPDATE project_notifications SET is_read = 1 WHERE user_id = ?", [user.id]);
  }
  return { success: true };
}

// ─── Admin Project Management & Dual Certification ───────────

export async function getAdminProjectManagementDataServer() {
  const admin = await requireProjectReviewer();

  const [domainsRes, challengesRes, enrollRes, subsRes, filesRes, histRes, evalRes, scoreRes, certsRes, adminNotifsRes] =
    await Promise.all([
      dbQuery("SELECT * FROM project_domains ORDER BY display_order ASC, name ASC"),
      dbQuery(
        `SELECT c.*, d.name AS domain_name
         FROM project_challenges c
         LEFT JOIN project_domains d ON d.slug = c.domain_slug
         ORDER BY d.display_order ASC, c.created_at DESC`
      ),
      dbQuery(
        `SELECT e.*, u.email AS student_email, COALESCE(p.full_name, u.full_name, u.email) AS student_name,
                c.title AS project_title, c.project_id AS project_code, c.domain_slug, d.name AS domain_name
         FROM project_enrollments e
         INNER JOIN project_challenges c ON c.id = e.project_id
         LEFT JOIN project_domains d ON d.slug = c.domain_slug
         LEFT JOIN users u ON u.id = e.user_id
         LEFT JOIN profiles p ON p.id = e.user_id
         ORDER BY e.updated_at DESC`
      ),
      dbQuery(
        `SELECT ps.*, u.email AS student_email, COALESCE(p.full_name, u.full_name, u.email) AS student_name,
                p.college AS student_college,
                c.title AS challenge_title, c.project_id AS project_code, c.domain_slug, c.industry,
                c.difficulty, c.passing_score, c.skill_assessment_min_score, c.evaluation_criteria_json,
                d.name AS domain_name
         FROM project_submissions ps
         INNER JOIN project_challenges c ON c.id = ps.project_id
         LEFT JOIN project_domains d ON d.slug = c.domain_slug
         LEFT JOIN users u ON u.id = ps.user_id
         LEFT JOIN profiles p ON p.id = ps.user_id
         ORDER BY ps.updated_at DESC`
      ),
      dbQuery("SELECT * FROM project_submission_files ORDER BY created_at DESC"),
      dbQuery("SELECT * FROM project_submission_history ORDER BY created_at DESC"),
      dbQuery("SELECT * FROM project_evaluations ORDER BY created_at DESC"),
      dbQuery("SELECT * FROM project_evaluation_scores ORDER BY created_at ASC"),
      dbQuery("SELECT * FROM project_certificates ORDER BY issued_at DESC"),
      dbQuery("SELECT * FROM project_notifications WHERE audience = 'admin' ORDER BY created_at DESC LIMIT 30"),
    ]);

  const filesBySub = new Map<string, any[]>();
  for (const f of filesRes.rows || []) {
    const arr = filesBySub.get(f.submission_id) || [];
    arr.push(f);
    filesBySub.set(f.submission_id, arr);
  }
  const histBySub = new Map<string, any[]>();
  for (const h of histRes.rows || []) {
    const arr = histBySub.get(h.submission_id) || [];
    arr.push(h);
    histBySub.set(h.submission_id, arr);
  }
  const evalBySub = new Map<string, any>();
  for (const e of evalRes.rows || []) {
    if (!evalBySub.has(e.submission_id)) {
      evalBySub.set(e.submission_id, {
        ...e,
        evaluated_skills: parseJsonArr<string>(e.evaluated_skills_json),
      });
    }
  }
  const scoresBySub = new Map<string, any[]>();
  for (const sc of scoreRes.rows || []) {
    const arr = scoresBySub.get(sc.submission_id) || [];
    arr.push(sc);
    scoresBySub.set(sc.submission_id, arr);
  }
  const certsBySub = new Map<string, any[]>();
  for (const ct of certsRes.rows || []) {
    const formatted = {
      ...ct,
      technologies: parseJsonArr<string>(ct.technologies),
      evaluated_skills: parseJsonArr<string>(ct.evaluated_skills),
      is_revoked: Boolean(ct.is_revoked),
    };
    const arr = certsBySub.get(ct.submission_id) || [];
    arr.push(formatted);
    certsBySub.set(ct.submission_id, arr);
  }

  const submissions = (subsRes.rows || []).map((s: any) => {
    const certs = certsBySub.get(s.id) || [];
    const criteria = parseJsonArr<EvaluationCriterionConfig>(
      s.evaluation_criteria_json,
      DEFAULT_PROJECT_EVAL_CRITERIA
    );
    return {
      ...s,
      technologies_used: parseJsonArr<string>(s.technologies_used),
      screenshots_json: parseJsonArr<string>(s.screenshots_json),
      evaluation_criteria: criteria.length > 0 ? criteria : DEFAULT_PROJECT_EVAL_CRITERIA,
      files: filesBySub.get(s.id) || [],
      history: histBySub.get(s.id) || [],
      evaluation: evalBySub.get(s.id) || null,
      scores: scoresBySub.get(s.id) || [],
      completionCert: certs.find((c) => c.certificate_type !== "skill_achievement") || null,
      skillCert: certs.find((c) => c.certificate_type === "skill_achievement") || null,
    };
  });

  const certificates = (certsRes.rows || []).map((c: any) => ({
    ...c,
    technologies: parseJsonArr<string>(c.technologies),
    evaluated_skills: parseJsonArr<string>(c.evaluated_skills),
    is_revoked: Boolean(c.is_revoked),
  }));

  return {
    reviewer: { id: admin.id, email: admin.email },
    domains: domainsRes.rows || [],
    projects: (challengesRes.rows || []).map(hydrateChallengeRow),
    enrollments: enrollRes.rows || [],
    submissions,
    certificates,
    notifications: adminNotifsRes.rows || [],
  };
}

export async function upsertProjectDomainServer(input: {
  id?: string;
  slug: string;
  name: string;
  description?: string;
  icon?: string;
  accentColor?: string;
  displayOrder?: number;
  isActive?: boolean;
}) {
  const admin = await requireProjectAdmin();
  const slug = safeStr(input.slug, 80).toLowerCase().replace(/[^a-z0-9-_]/g, "");
  const name = safeStr(input.name, 160);
  if (!slug || !name) throw new Error("Domain slug and name are required.");

  if (input.id) {
    await dbQuery(
      `UPDATE project_domains SET slug = ?, name = ?, description = ?, icon = ?, accent_color = ?, display_order = ?, is_active = ? WHERE id = ?`,
      [
        slug,
        name,
        safeStr(input.description, 1000),
        safeStr(input.icon || "Code2", 40),
        safeStr(input.accentColor || "#f95c4b", 40),
        Number(input.displayOrder || 0),
        input.isActive === false ? 0 : 1,
        input.id,
      ]
    );
    await writeAuditLog({ query: dbQuery }, admin, "project_domain_updated", input.id, `Updated domain ${name}`);
    return { success: true, id: input.id };
  }

  const id = crypto.randomUUID();
  await dbQuery(
    `INSERT INTO project_domains (id, slug, name, description, icon, accent_color, display_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      slug,
      name,
      safeStr(input.description, 1000),
      safeStr(input.icon || "Code2", 40),
      safeStr(input.accentColor || "#f95c4b", 40),
      Number(input.displayOrder || 99),
      input.isActive === false ? 0 : 1,
    ]
  );
  await writeAuditLog({ query: dbQuery }, admin, "project_domain_created", id, `Created domain ${name}`);
  return { success: true, id };
}

export async function upsertProjectChallengeServer(input: {
  id?: string;
  projectId?: string;
  domainSlug: string;
  title: string;
  difficulty: "beginner" | "intermediate" | "advanced" | "expert";
  estimatedDuration: string;
  summary: string;
  problemStatement: string;
  objectives: string[];
  requiredFeatures: string[];
  optionalFeatures: string[];
  technicalRequirements: string[];
  guidelines: string[];
  submissionRequirements: string[];
  technologies: string[];
  evaluationCriteria: EvaluationCriterionConfig[];
  passingScore: number;
  skillAssessmentMinScore: number;
  isPublished: boolean;
}) {
  const admin = await requireProjectAdmin();

  const title = safeStr(input.title, 220);
  if (!title) throw new Error("Project title is required.");

  const criteria = (input.evaluationCriteria || DEFAULT_PROJECT_EVAL_CRITERIA).map((c) => ({
    key: safeStr(c.key, 60) || "criterion",
    label: safeStr(c.label, 120) || "Criterion",
    max: Math.max(1, Number(c.max || 10)),
  }));
  const totalMarks = criteria.reduce((sum, c) => sum + c.max, 0);
  if (totalMarks !== 100) {
    throw new Error(`Evaluation criteria weights must sum to 100 marks (currently ${totalMarks}).`);
  }

  const domRes = await dbQuery<{ id: string; name: string }>(
    "SELECT id, name FROM project_domains WHERE slug = ? LIMIT 1",
    [input.domainSlug]
  );
  const domainId = domRes.rows[0]?.id || null;
  const domainName = domRes.rows[0]?.name || input.domainSlug;

  const projectCode = safeStr(input.projectId, 80) || `PRJ-${input.domainSlug.toUpperCase()}-${Date.now().toString().slice(-4)}`;
  const difficulty = ["beginner", "intermediate", "advanced", "expert"].includes(input.difficulty)
    ? input.difficulty
    : "intermediate";
  const tier = difficulty === "beginner" ? "1" : difficulty === "intermediate" ? "2" : "3";

  if (input.id) {
    await dbQuery(
      `UPDATE project_challenges SET
        project_id = ?, domain_id = ?, domain_slug = ?, title = ?, industry = ?, difficulty = ?,
        summary = ?, business_background = ?, problem_statement = ?,
        objectives_json = ?, business_requirements = ?, functional_requirements = ?,
        optional_features_json = ?, technical_requirements = ?,
        guidelines_json = ?, submission_requirements_json = ?, expected_deliverables = ?,
        evaluation_criteria = ?, evaluation_criteria_json = ?, technologies = ?,
        estimated_duration = ?, tier = ?, passing_score = ?, skill_assessment_min_score = ?,
        is_published = ?, updated_at = NOW(3)
       WHERE id = ?`,
      [
        projectCode,
        domainId,
        input.domainSlug,
        title,
        domainName,
        difficulty,
        safeStr(input.summary, 3000),
        safeStr(input.summary, 3000),
        safeStr(input.problemStatement, 4000),
        JSON.stringify(input.objectives || []),
        JSON.stringify(input.requiredFeatures || []),
        JSON.stringify(input.requiredFeatures || []),
        JSON.stringify(input.optionalFeatures || []),
        JSON.stringify(input.technicalRequirements || []),
        JSON.stringify(input.guidelines || []),
        JSON.stringify(input.submissionRequirements || []),
        JSON.stringify(input.submissionRequirements || []),
        JSON.stringify(criteria.map((c) => `${c.label} (${c.max} marks)`)),
        JSON.stringify(criteria),
        JSON.stringify(input.technologies || []),
        safeStr(input.estimatedDuration || "2-4 Weeks", 60),
        tier,
        Math.min(100, Math.max(40, Number(input.passingScore || 70))),
        Math.min(100, Math.max(50, Number(input.skillAssessmentMinScore || 80))),
        input.isPublished ? 1 : 0,
        input.id,
      ]
    );
    await writeAuditLog({ query: dbQuery }, admin, "project_updated", input.id, `Updated project ${title}`);
    return { success: true, id: input.id };
  }

  const id = crypto.randomUUID();
  await dbQuery(
    `INSERT INTO project_challenges (
      id, project_id, domain_id, domain_slug, title, industry, difficulty,
      summary, business_background, problem_statement,
      objectives_json, business_requirements, functional_requirements,
      optional_features_json, technical_requirements, expected_deliverables,
      guidelines_json, submission_requirements_json,
      evaluation_criteria, evaluation_criteria_json, technologies, resources,
      min_duration, estimated_duration, tier, passing_score, skill_assessment_min_score,
      is_published, is_archived, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', 14, ?, ?, ?, ?, ?, 0, NOW(3), NOW(3))`,
    [
      id,
      projectCode,
      domainId,
      input.domainSlug,
      title,
      domainName,
      difficulty,
      safeStr(input.summary, 3000),
      safeStr(input.summary, 3000),
      safeStr(input.problemStatement, 4000),
      JSON.stringify(input.objectives || []),
      JSON.stringify(input.requiredFeatures || []),
      JSON.stringify(input.requiredFeatures || []),
      JSON.stringify(input.optionalFeatures || []),
      JSON.stringify(input.technicalRequirements || []),
      JSON.stringify(input.submissionRequirements || []),
      JSON.stringify(input.guidelines || []),
      JSON.stringify(input.submissionRequirements || []),
      JSON.stringify(criteria.map((c) => `${c.label} (${c.max} marks)`)),
      JSON.stringify(criteria),
      JSON.stringify(input.technologies || []),
      safeStr(input.estimatedDuration || "2-4 Weeks", 60),
      tier,
      Math.min(100, Math.max(40, Number(input.passingScore || 70))),
      Math.min(100, Math.max(50, Number(input.skillAssessmentMinScore || 80))),
      input.isPublished ? 1 : 0,
    ]
  );
  await writeAuditLog({ query: dbQuery }, admin, "project_created", id, `Created project ${title}`);
  return { success: true, id };
}

export async function archiveProjectChallengeServer(projectId: string, archive = true) {
  const admin = await requireProjectAdmin();
  await dbQuery(
    "UPDATE project_challenges SET is_archived = ?, is_published = ? WHERE id = ?",
    [archive ? 1 : 0, archive ? 0 : 1, projectId]
  );
  await writeAuditLog({ query: dbQuery }, admin, archive ? "project_archived" : "project_restored", projectId, `Project ${projectId}`);
  return { success: true };
}

export async function startProjectReviewServer(submissionId: string) {
  const reviewer = await requireProjectReviewer();

  await withTransaction(async (tx) => {
    const subRes = await tx.query(
      `SELECT ps.*, c.title AS challenge_title
       FROM project_submissions ps
       INNER JOIN project_challenges c ON c.id = ps.project_id
       WHERE ps.id = ? LIMIT 1`,
      [submissionId]
    );
    const sub = subRes.rows?.[0];
    if (!sub) throw new Error("Submission not found.");

    await tx.query("UPDATE project_submissions SET status = 'under_review', updated_at = NOW(3) WHERE id = ?", [submissionId]);
    if (sub.enrollment_id) {
      await tx.query("UPDATE project_enrollments SET status = 'under_review', progress_percent = 90, updated_at = NOW() WHERE id = ?", [sub.enrollment_id]);
    } else {
      await tx.query(
        "UPDATE project_enrollments SET status = 'under_review', progress_percent = 90, updated_at = NOW() WHERE user_id = ? AND project_id = ?",
        [sub.user_id, sub.project_id]
      );
    }

    await tx.query(
      `INSERT INTO project_submission_history
       (id, submission_id, project_id, user_id, action, previous_status, new_status, notes, changed_by, created_at)
       VALUES (?, ?, ?, ?, 'review_started', ?, 'under_review', 'Evaluator started reviewing the submission', ?, NOW())`,
      [crypto.randomUUID(), submissionId, sub.project_id, sub.user_id, sub.status, reviewer.id]
    );

    await emitNotification(tx, {
      userId: sub.user_id,
      audience: "student",
      projectId: sub.project_id,
      submissionId,
      title: "Project Review Started",
      message: `An evaluator has started reviewing your submission for "${sub.challenge_title}".`,
      notifType: "review_started",
      link: `/dashboard?tab=projects`,
    });
  });

  return { success: true };
}

async function createCertificateRecordTx(
  tx: { query: (sql: string, params?: any[]) => Promise<any> },
  params: {
    certificateType: "project_completion" | "skill_achievement";
    submission: any;
    challenge: any;
    participantName: string;
    totalScore: number;
    evaluatedSkills: string[];
    achievementLevel?: string | null;
  }
) {
  const existingRes = await tx.query(
    `SELECT * FROM project_certificates
     WHERE submission_id = ? AND certificate_type = ? AND COALESCE(is_revoked, 0) = 0
     LIMIT 1`,
    [params.submission.id, params.certificateType]
  );
  if (existingRes.rows && existingRes.rows.length > 0) {
    return { certificate: existingRes.rows[0], created: false };
  }

  const certId =
    params.certificateType === "skill_achievement"
      ? generateSkillCertId()
      : generateProjectCertId();
  const verifyUrl = `${getPublicSiteUrl()}/verify-certificate?cert=${certId}`;
  const verificationHash = crypto
    .createHash("sha256")
    .update(`${certId}:${params.submission.user_id}:${params.challenge.id}:${params.certificateType}`)
    .digest("hex");

  const rowId = crypto.randomUUID();
  await tx.query(
    `INSERT INTO project_certificates (
      id, cert_id, certificate_type, submission_id, user_id, project_id,
      participant_name, project_title, industry, difficulty,
      technologies, evaluated_skills, achievement_level, final_score,
      completion_date, verification_hash, verification_url, is_revoked,
      issued_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE(), ?, ?, 0, NOW(3), NOW())`,
    [
      rowId,
      certId,
      params.certificateType,
      params.submission.id,
      params.submission.user_id,
      params.challenge.id,
      params.participantName,
      params.challenge.title,
      params.challenge.domain_name || params.challenge.industry || "Full Stack Development",
      params.challenge.difficulty || "intermediate",
      JSON.stringify(parseJsonArr<string>(params.challenge.technologies)),
      JSON.stringify(params.evaluatedSkills),
      params.achievementLevel || null,
      params.totalScore,
      verificationHash,
      verifyUrl,
    ]
  );

  return {
    certificate: {
      id: rowId,
      cert_id: certId,
      certificate_type: params.certificateType,
      verification_url: verifyUrl,
    },
    created: true,
  };
}

export interface EvaluateProjectInput {
  submissionId: string;
  decision: "approved" | "revision_required" | "rejected";
  criteriaScores: Array<{ key: string; label: string; max: number; awarded: number }>;
  feedback: string;
  issueCompletionCertificate?: boolean;
  issueSkillCertificate?: boolean;
  skillAssessmentPassed?: boolean;
  skillAssessmentScore?: number;
  evaluatedSkills?: string[];
  achievementLevel?: string;
}

export async function evaluateProjectSubmissionServer(input: EvaluateProjectInput) {
  const reviewer = await requireProjectReviewer();

  const feedback = safeStr(input.feedback, 4000);
  if (!feedback) {
    throw new Error("Evaluator feedback is required.");
  }

  const out = await withTransaction(async (tx) => {
    const subRes = await tx.query(
      `SELECT ps.*, COALESCE(p.full_name, u.full_name, u.email) AS student_name,
              c.id AS chal_id, c.project_id AS chal_code, c.title AS chal_title,
              c.industry AS chal_industry, c.difficulty AS chal_difficulty,
              c.technologies AS chal_technologies, c.passing_score AS chal_passing_score,
              c.skill_assessment_min_score AS chal_skill_min,
              d.name AS domain_name
       FROM project_submissions ps
       INNER JOIN project_challenges c ON c.id = ps.project_id
       LEFT JOIN project_domains d ON d.slug = c.domain_slug
       LEFT JOIN users u ON u.id = ps.user_id
       LEFT JOIN profiles p ON p.id = ps.user_id
       WHERE ps.id = ? LIMIT 1`,
      [input.submissionId]
    );
    const sub = subRes.rows?.[0];
    if (!sub) throw new Error("Project submission not found.");

    let serverTotal = 0;
    const scoreRows: Array<{ key: string; label: string; max: number; awarded: number }> = [];
    for (const c of input.criteriaScores || []) {
      const max = Math.max(1, Number(c.max || 0));
      const awarded = Math.min(max, Math.max(0, Number(c.awarded || 0)));
      serverTotal += awarded;
      scoreRows.push({
        key: safeStr(c.key, 60),
        label: safeStr(c.label, 120),
        max,
        awarded,
      });
    }

    const passingScore = Number(sub.chal_passing_score || DEFAULT_PASSING_SCORE);
    const skillMinScore = Number(sub.chal_skill_min || DEFAULT_SKILL_PASSING_SCORE);

    if (input.decision === "approved" && serverTotal < passingScore) {
      throw new Error(
        `Cannot approve: total score (${serverTotal}) is below the required passing score (${passingScore}/100). Request revision or adjust rubric scores.`
      );
    }

    const evalSkills = (input.evaluatedSkills || []).map((s) => safeStr(s, 80)).filter(Boolean);
    const skillScore = input.skillAssessmentScore !== undefined ? Number(input.skillAssessmentScore) : serverTotal;
    const skillPassed = Boolean(input.skillAssessmentPassed && skillScore >= skillMinScore && evalSkills.length > 0);

    if (input.issueSkillCertificate && !skillPassed) {
      throw new Error(
        `Skill Achievement Certificate requires independent skill assessment verification passed with score >= ${skillMinScore}/100 and at least one evaluated technical skill.`
      );
    }

    const reviewerName = reviewer.user_metadata?.full_name || reviewer.email;
    const evalId = crypto.randomUUID();

    // Upsert evaluation record cleanly
    await tx.query("DELETE FROM project_evaluation_scores WHERE submission_id = ?", [sub.id]);
    await tx.query("DELETE FROM project_evaluations WHERE submission_id = ?", [sub.id]);

    const legacyMap: Record<string, number> = {};
    for (const sr of scoreRows) legacyMap[sr.key] = sr.awarded;

    await tx.query(
      `INSERT INTO project_evaluations (
        id, submission_id, problem_solving, ui_ux_design, functionality, code_quality,
        architecture, database_design, performance, security, scalability, documentation,
        total_score, feedback, evaluator_id, evaluator_name, review_decision,
        skill_assessment_score, skill_assessment_passed, evaluated_skills_json, achievement_level,
        criteria_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(3))`,
      [
        evalId,
        sub.id,
        legacyMap.problem_solving || 0,
        legacyMap.ui_ux_design || 0,
        legacyMap.functionality || 0,
        legacyMap.code_quality || 0,
        legacyMap.architecture || 0,
        legacyMap.database_design || 0,
        legacyMap.performance || 0,
        legacyMap.security || 0,
        legacyMap.scalability || 0,
        legacyMap.documentation || legacyMap.deployment || 0,
        serverTotal,
        feedback,
        reviewer.id,
        reviewerName,
        input.decision,
        skillScore,
        skillPassed ? 1 : 0,
        JSON.stringify(evalSkills),
        safeStr(input.achievementLevel || "Distinguished", 80),
        JSON.stringify(scoreRows),
      ]
    );

    for (const sr of scoreRows) {
      await tx.query(
        `INSERT INTO project_evaluation_scores (id, evaluation_id, submission_id, criteria_key, criteria_label, max_marks, awarded_marks, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
        [crypto.randomUUID(), evalId, sub.id, sr.key, sr.label, sr.max, sr.awarded]
      );
    }

    await tx.query(
      `UPDATE project_submissions
       SET status = ?, final_score = ?, evaluated_at = NOW(3), reviewed_at = NOW(), evaluator_id = ?, updated_at = NOW(3)
       WHERE id = ?`,
      [input.decision, serverTotal, reviewer.id, sub.id]
    );

    const progress = input.decision === "approved" ? 100 : input.decision === "revision_required" ? 60 : 40;
    await tx.query(
      `UPDATE project_enrollments SET status = ?, progress_percent = ?, updated_at = NOW() WHERE user_id = ? AND project_id = ?`,
      [input.decision, progress, sub.user_id, sub.project_id]
    );

    await tx.query(
      `INSERT INTO project_submission_history
       (id, submission_id, project_id, user_id, action, previous_status, new_status, notes, changed_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        crypto.randomUUID(),
        sub.id,
        sub.project_id,
        sub.user_id,
        `evaluated_${input.decision}`,
        sub.status,
        input.decision,
        `Score: ${serverTotal}/100. ${feedback}`,
        reviewer.id,
      ]
    );

    const challengeMeta = {
      id: sub.chal_id,
      project_id: sub.chal_code,
      title: sub.chal_title,
      industry: sub.chal_industry,
      domain_name: sub.domain_name,
      difficulty: sub.chal_difficulty,
      technologies: sub.chal_technologies,
    };

    const issuedCertificates: Array<{ type: string; certId: string }> = [];

    if (input.decision === "approved") {
      await emitNotification(tx, {
        userId: sub.user_id,
        audience: "student",
        projectId: sub.project_id,
        submissionId: sub.id,
        title: "Project Approved!",
        message: `Congratulations! "${sub.chal_title}" passed evaluation with ${serverTotal}/100.`,
        notifType: "project_approved",
        link: `/dashboard?tab=projects`,
      });

      // Certificate 1: Project Completion Certificate (if project completion eligibility opted in)
      if (input.issueCompletionCertificate) {
        const res1 = await createCertificateRecordTx(tx, {
          certificateType: "project_completion",
          submission: sub,
          challenge: challengeMeta,
          participantName: sub.student_name || "Student",
          totalScore: serverTotal,
          evaluatedSkills: evalSkills,
        });
        if (res1.created) {
          issuedCertificates.push({ type: "project_completion", certId: res1.certificate.cert_id });
          await emitNotification(tx, {
            userId: sub.user_id,
            audience: "student",
            projectId: sub.project_id,
            submissionId: sub.id,
            title: "Project Completion Certificate Ready",
            message: `Your Project Completion Certificate (${res1.certificate.cert_id}) is ready for download.`,
            notifType: "certificate_ready",
            link: `/dashboard?tab=projects`,
          });
        }
      }

      // Certificate 2: Skill Achievement Certificate (ONLY when independent skill assessment criteria are satisfied)
      if (input.issueSkillCertificate && skillPassed) {
        const res2 = await createCertificateRecordTx(tx, {
          certificateType: "skill_achievement",
          submission: sub,
          challenge: challengeMeta,
          participantName: sub.student_name || "Student",
          totalScore: skillScore,
          evaluatedSkills: evalSkills,
          achievementLevel: safeStr(input.achievementLevel || (skillScore >= 90 ? "Mastery" : "Proficient"), 80),
        });
        if (res2.created) {
          issuedCertificates.push({ type: "skill_achievement", certId: res2.certificate.cert_id });
          await emitNotification(tx, {
            userId: sub.user_id,
            audience: "student",
            projectId: sub.project_id,
            submissionId: sub.id,
            title: "Skill Achievement Certificate Earned",
            message: `Your independent Skill Achievement Certificate (${res2.certificate.cert_id}) for ${evalSkills.slice(0, 3).join(", ")} is ready!`,
            notifType: "certificate_ready",
            link: `/dashboard?tab=projects`,
          });
        }
      }
    } else if (input.decision === "revision_required") {
      await emitNotification(tx, {
        userId: sub.user_id,
        audience: "student",
        projectId: sub.project_id,
        submissionId: sub.id,
        title: "Project Revision Requested",
        message: `Reviewer requested revisions on "${sub.chal_title}". Feedback: ${feedback.slice(0, 140)}`,
        notifType: "revision_requested",
        link: `/projects/${sub.project_id}/submit`,
      });
    } else {
      await emitNotification(tx, {
        userId: sub.user_id,
        audience: "student",
        projectId: sub.project_id,
        submissionId: sub.id,
        title: "Project Submission Update",
        message: `Your submission for "${sub.chal_title}" was marked rejected (${serverTotal}/100). See feedback in My Projects.`,
        notifType: "project_rejected",
        link: `/dashboard?tab=projects`,
      });
    }

    await writeAuditLog(
      tx,
      reviewer,
      `project_${input.decision}`,
      sub.id,
      `Evaluated submission ${sub.id}: ${input.decision} (${serverTotal}/100). Certs: ${issuedCertificates.map((c) => c.certId).join(", ") || "none"}`
    );

    return { totalScore: serverTotal, issuedCertificates };
  });

  return { success: true, ...out };
}

export async function issueProjectCertificateIndependentServer(input: {
  submissionId: string;
  certificateType: "project_completion" | "skill_achievement";
  evaluatedSkills?: string[];
  achievementLevel?: string;
  skillAssessmentScore?: number;
}) {
  const admin = await requireProjectAdmin();

  const res = await withTransaction(async (tx) => {
    const subRes = await tx.query(
      `SELECT ps.*, COALESCE(p.full_name, u.full_name, u.email) AS student_name,
              c.id AS chal_id, c.project_id AS chal_code, c.title AS chal_title,
              c.industry AS chal_industry, c.difficulty AS chal_difficulty,
              c.technologies AS chal_technologies, c.passing_score AS chal_passing_score,
              c.skill_assessment_min_score AS chal_skill_min,
              d.name AS domain_name,
              pe.total_score AS eval_score, pe.skill_assessment_score, pe.skill_assessment_passed, pe.evaluated_skills_json
       FROM project_submissions ps
       INNER JOIN project_challenges c ON c.id = ps.project_id
       LEFT JOIN project_domains d ON d.slug = c.domain_slug
       LEFT JOIN users u ON u.id = ps.user_id
       LEFT JOIN profiles p ON p.id = ps.user_id
       LEFT JOIN project_evaluations pe ON pe.submission_id = ps.id
       WHERE ps.id = ? LIMIT 1`,
      [input.submissionId]
    );
    const sub = subRes.rows?.[0];
    if (!sub) throw new Error("Submission not found.");
    if (sub.status !== "approved") {
      throw new Error("Submission must be approved before issuing a certificate.");
    }

    const totalScore = Number(sub.final_score ?? sub.eval_score ?? 0);
    const passingScore = Number(sub.chal_passing_score || DEFAULT_PASSING_SCORE);

    if (input.certificateType === "project_completion") {
      if (totalScore < passingScore) {
        throw new Error(`Project score (${totalScore}) is below passing threshold (${passingScore}).`);
      }
      const out1 = await createCertificateRecordTx(tx, {
        certificateType: "project_completion",
        submission: sub,
        challenge: {
          id: sub.chal_id,
          project_id: sub.chal_code,
          title: sub.chal_title,
          industry: sub.chal_industry,
          domain_name: sub.domain_name,
          difficulty: sub.chal_difficulty,
          technologies: sub.chal_technologies,
        },
        participantName: sub.student_name || "Student",
        totalScore,
        evaluatedSkills: parseJsonArr<string>(sub.evaluated_skills_json),
      });
      if (!out1.created) {
        throw new Error(`Project Completion Certificate (${out1.certificate.cert_id}) already exists.`);
      }
      await emitNotification(tx, {
        userId: sub.user_id,
        audience: "student",
        projectId: sub.project_id,
        submissionId: sub.id,
        title: "Project Completion Certificate Generated",
        message: `Certificate ${out1.certificate.cert_id} for "${sub.chal_title}" is ready to download.`,
        notifType: "certificate_ready",
        link: `/dashboard?tab=projects`,
      });
      return out1;
    }

    // Independent eligibility check for Skill Achievement Certificate
    const skillMin = Number(sub.chal_skill_min || DEFAULT_SKILL_PASSING_SCORE);
    const skillScore = Number(input.skillAssessmentScore ?? sub.skill_assessment_score ?? totalScore);
    const skills = (input.evaluatedSkills && input.evaluatedSkills.length > 0
      ? input.evaluatedSkills
      : parseJsonArr<string>(sub.evaluated_skills_json)
    )
      .map((s) => safeStr(s, 80))
      .filter(Boolean);

    if (skillScore < skillMin || skills.length === 0) {
      throw new Error(
        `Skill Achievement eligibility not met: requires skill assessment score >= ${skillMin}/100 and evaluated technical skills.`
      );
    }

    const out2 = await createCertificateRecordTx(tx, {
      certificateType: "skill_achievement",
      submission: sub,
      challenge: {
        id: sub.chal_id,
        project_id: sub.chal_code,
        title: sub.chal_title,
        industry: sub.chal_industry,
        domain_name: sub.domain_name,
        difficulty: sub.chal_difficulty,
        technologies: sub.chal_technologies,
      },
      participantName: sub.student_name || "Student",
      totalScore: skillScore,
      evaluatedSkills: skills,
      achievementLevel: safeStr(input.achievementLevel || (skillScore >= 90 ? "Mastery" : "Proficient"), 80),
    });
    if (!out2.created) {
      throw new Error(`Skill Achievement Certificate (${out2.certificate.cert_id}) already exists.`);
    }

    await tx.query(
      "UPDATE project_evaluations SET skill_assessment_passed = 1, skill_assessment_score = ?, evaluated_skills_json = ? WHERE submission_id = ?",
      [skillScore, JSON.stringify(skills), sub.id]
    );

    await emitNotification(tx, {
      userId: sub.user_id,
      audience: "student",
      projectId: sub.project_id,
      submissionId: sub.id,
      title: "Skill Achievement Certificate Generated",
      message: `Your Skill Achievement Certificate (${out2.certificate.cert_id}) is ready to download!`,
      notifType: "certificate_ready",
      link: `/dashboard?tab=projects`,
    });

    await writeAuditLog(tx, admin, "project_cert_issued", out2.certificate.cert_id, `Issued ${input.certificateType} for ${sub.id}`);
    return out2;
  });

  return { success: true, ...res };
}

export async function revokeProjectCertificateServer(certId: string, reason: string) {
  const admin = await requireProjectAdmin();
  const cleanReason = safeStr(reason, 1000) || "Revoked by administrator";

  const certRes = await dbQuery<any>(
    "SELECT id, cert_id, user_id, project_title FROM project_certificates WHERE cert_id = ? LIMIT 1",
    [certId]
  );
  if (!certRes.rows || certRes.rows.length === 0) {
    throw new Error("Certificate not found.");
  }
  const cert = certRes.rows[0];

  await withTransaction(async (tx) => {
    await tx.query(
      "UPDATE project_certificates SET is_revoked = 1, revoked_at = NOW(), revoked_by = ?, revoked_reason = ? WHERE cert_id = ?",
      [admin.id, cleanReason, certId]
    );
    await writeAuditLog(tx, admin, "project_cert_revoked", certId, cleanReason);
    if (cert.user_id) {
      await emitNotification(tx, {
        userId: cert.user_id,
        audience: "student",
        title: "Certificate Status Updated",
        message: `Certificate ${cert.cert_id} (${cert.project_title}) has been revoked by administration. Reason: ${cleanReason}`,
        notifType: "certificate_revoked",
        link: `/verify-certificate?cert=${cert.cert_id}`,
      });
    }
  });

  return { success: true };
}
