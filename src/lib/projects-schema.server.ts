import crypto from "crypto";
import { dbQuery } from "./db.server";
import {
  PROJECT_DOMAINS_SEED,
  generate51ProjectChallenges,
} from "./projects-seed.server";

export interface EvaluationCriterionConfig {
  key: string;
  label: string;
  max: number;
}

export const DEFAULT_PROJECT_EVAL_CRITERIA: EvaluationCriterionConfig[] = [
  { key: "functionality", label: "Functionality", max: 30 },
  { key: "code_quality", label: "Code Quality", max: 20 },
  { key: "ui_ux_design", label: "UI/UX Design", max: 15 },
  { key: "problem_solving", label: "Problem Solving", max: 15 },
  { key: "documentation", label: "Documentation", max: 10 },
  { key: "deployment", label: "Deployment", max: 10 },
];

export const DEFAULT_PASSING_SCORE = 70;
export const DEFAULT_SKILL_PASSING_SCORE = 80;

let projectsSchemaPromise: Promise<void> | null = null;

async function ensureCol(
  table: string,
  col: string,
  definition: string
): Promise<void> {
  const existing = await dbQuery<{ c: number }>(
    `SELECT COUNT(*) AS c
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, col]
  );
  if (Number(existing.rows[0]?.c || 0) === 0) {
    await dbQuery(`ALTER TABLE \`${table}\` ADD COLUMN \`${col}\` ${definition}`);
  }
}

async function ensureIndex(
  table: string,
  indexName: string,
  createSql: string
): Promise<void> {
  const existing = await dbQuery<{ c: number }>(
    `SELECT COUNT(*) AS c
     FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`,
    [table, indexName]
  );
  if (Number(existing.rows[0]?.c || 0) === 0) {
    await dbQuery(createSql);
  }
}

function mapLegacyIndustryToDomainSlug(industry?: string | null): string {
  const raw = String(industry || "").toLowerCase();
  if (raw.includes("mern")) return "mernstack";
  if (raw.includes("mean")) return "meanstack";
  if (raw.includes("full stack") || raw.includes("retail") || raw.includes("healthcare") || raw.includes("fintech")) {
    return "fullstack";
  }
  if (raw.includes("gen") || raw.includes("prompt")) return "genai";
  if (raw.includes("ai") || raw.includes("ml") || raw.includes("hr") || raw.includes("education")) {
    return "aiml";
  }
  if (raw.includes("data science")) return "datascience";
  if (raw.includes("data analytics")) return "dataanalytics";
  if (raw.includes("power bi") || raw.includes("bi")) return "powerbi";
  if (raw.includes("ui/ux") || raw.includes("uiux")) return "uiux";
  if (raw.includes("graphic")) return "graphicdesign";
  if (raw.includes("cyber") || raw.includes("security")) return "cybersecurity";
  if (raw.includes("cloud")) return "cloudcomputing";
  if (raw.includes("devops")) return "devops";
  if (raw.includes("test") || raw.includes("qa")) return "softwaretesting";
  if (raw.includes("mobile") || raw.includes("flutter") || raw.includes("android")) return "mobileapp";
  if (raw.includes("java")) return "java";
  if (raw.includes("python")) return "python";
  return "fullstack";
}

export async function ensureProjectsSchemaMigrated(): Promise<void> {
  if (projectsSchemaPromise) {
    return projectsSchemaPromise;
  }

  projectsSchemaPromise = (async () => {
    try {
      // 1. project_domains
      await dbQuery(`
        CREATE TABLE IF NOT EXISTS project_domains (
          id VARCHAR(36) NOT NULL PRIMARY KEY,
          slug VARCHAR(100) NOT NULL UNIQUE,
          name VARCHAR(191) NOT NULL,
          description TEXT NULL,
          icon VARCHAR(64) NULL,
          accent_color VARCHAR(64) NULL,
          display_order INT NOT NULL DEFAULT 0,
          is_active TINYINT(1) NOT NULL DEFAULT 1,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      // 2. Extend existing project_challenges safely (non-destructive)
      await ensureCol("project_challenges", "domain_id", "VARCHAR(36) NULL");
      await ensureCol("project_challenges", "domain_slug", "VARCHAR(100) NULL");
      await ensureCol("project_challenges", "summary", "TEXT NULL");
      await ensureCol("project_challenges", "objectives_json", "JSON NULL");
      await ensureCol("project_challenges", "optional_features_json", "JSON NULL");
      await ensureCol("project_challenges", "guidelines_json", "JSON NULL");
      await ensureCol("project_challenges", "submission_requirements_json", "JSON NULL");
      await ensureCol("project_challenges", "evaluation_criteria_json", "JSON NULL");
      await ensureCol("project_challenges", "passing_score", "INT NOT NULL DEFAULT 70");
      await ensureCol("project_challenges", "skill_assessment_min_score", "INT NOT NULL DEFAULT 80");
      await ensureCol("project_challenges", "estimated_duration", "VARCHAR(80) NOT NULL DEFAULT '2-4 Weeks'");
      await ensureCol("project_challenges", "is_archived", "TINYINT(1) NOT NULL DEFAULT 0");

      // 3. project_enrollments
      await dbQuery(`
        CREATE TABLE IF NOT EXISTS project_enrollments (
          id VARCHAR(36) NOT NULL PRIMARY KEY,
          project_id VARCHAR(36) NOT NULL,
          user_id VARCHAR(64) NOT NULL,
          status VARCHAR(50) NOT NULL DEFAULT 'not_started',
          progress_percent INT NOT NULL DEFAULT 0,
          enrolled_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          started_at DATETIME NULL,
          submitted_at DATETIME NULL,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          UNIQUE KEY uq_proj_enroll_user_proj (user_id, project_id),
          KEY idx_proj_enroll_proj (project_id),
          KEY idx_proj_enroll_status (status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      // 4. Extend existing project_submissions safely
      await ensureCol("project_submissions", "enrollment_id", "VARCHAR(36) NULL");
      await ensureCol("project_submissions", "project_title", "VARCHAR(255) NULL");
      await ensureCol("project_submissions", "project_description", "TEXT NULL");
      await ensureCol("project_submissions", "technologies_used", "JSON NULL");
      await ensureCol("project_submissions", "figma_url", "TEXT NULL");
      await ensureCol("project_submissions", "portfolio_url", "TEXT NULL");
      await ensureCol("project_submissions", "screenshots_json", "JSON NULL");
      await ensureCol("project_submissions", "revision_count", "INT NOT NULL DEFAULT 0");
      await ensureCol("project_submissions", "submitted_at", "DATETIME NULL");
      await ensureCol("project_submissions", "reviewed_at", "DATETIME NULL");

      // Allow UI/UX and Graphic Design submissions without GitHub URL
      await dbQuery("ALTER TABLE project_submissions MODIFY COLUMN github_url TEXT NULL").catch(() => {});

      // 5. project_submission_files
      await dbQuery(`
        CREATE TABLE IF NOT EXISTS project_submission_files (
          id VARCHAR(36) NOT NULL PRIMARY KEY,
          submission_id VARCHAR(36) NOT NULL,
          user_id VARCHAR(64) NOT NULL,
          file_type VARCHAR(50) NOT NULL,
          file_name VARCHAR(255) NOT NULL,
          file_url TEXT NOT NULL,
          file_size BIGINT NOT NULL DEFAULT 0,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          KEY idx_psf_sub (submission_id),
          KEY idx_psf_user (user_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      // 6. project_submission_history
      await dbQuery(`
        CREATE TABLE IF NOT EXISTS project_submission_history (
          id VARCHAR(36) NOT NULL PRIMARY KEY,
          submission_id VARCHAR(36) NOT NULL,
          project_id VARCHAR(36) NOT NULL,
          user_id VARCHAR(64) NOT NULL,
          action VARCHAR(80) NOT NULL,
          previous_status VARCHAR(50) NULL,
          new_status VARCHAR(50) NOT NULL,
          notes TEXT NULL,
          payload_snapshot JSON NULL,
          changed_by VARCHAR(64) NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          KEY idx_psh_sub (submission_id),
          KEY idx_psh_proj (project_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      // 7. Extend project_evaluations + add project_evaluation_scores
      await ensureCol("project_evaluations", "evaluator_id", "VARCHAR(64) NULL");
      await ensureCol("project_evaluations", "evaluator_name", "VARCHAR(191) NULL");
      await ensureCol("project_evaluations", "review_decision", "VARCHAR(50) NULL");
      await ensureCol("project_evaluations", "skill_assessment_score", "DECIMAL(5,1) NULL");
      await ensureCol("project_evaluations", "skill_assessment_passed", "TINYINT(1) NOT NULL DEFAULT 0");
      await ensureCol("project_evaluations", "evaluated_skills_json", "JSON NULL");
      await ensureCol("project_evaluations", "achievement_level", "VARCHAR(80) NULL");
      await ensureCol("project_evaluations", "criteria_json", "JSON NULL");

      await dbQuery(`
        CREATE TABLE IF NOT EXISTS project_evaluation_scores (
          id VARCHAR(36) NOT NULL PRIMARY KEY,
          evaluation_id VARCHAR(36) NOT NULL,
          submission_id VARCHAR(36) NOT NULL,
          criteria_key VARCHAR(80) NOT NULL,
          criteria_label VARCHAR(191) NOT NULL,
          max_marks INT NOT NULL,
          awarded_marks DECIMAL(5,1) NOT NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          KEY idx_pes_eval (evaluation_id),
          KEY idx_pes_sub (submission_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      // 8. Extend project_certificates for Dual Certificate + Revocation + Duplicate Guard
      await ensureCol("project_certificates", "certificate_type", "VARCHAR(50) NOT NULL DEFAULT 'project_completion'");
      await ensureCol("project_certificates", "difficulty", "VARCHAR(50) NULL");
      await ensureCol("project_certificates", "evaluated_skills", "JSON NULL");
      await ensureCol("project_certificates", "achievement_level", "VARCHAR(80) NULL");
      await ensureCol("project_certificates", "verification_hash", "VARCHAR(255) NULL");
      await ensureCol("project_certificates", "verification_url", "VARCHAR(255) NULL");
      await ensureCol("project_certificates", "pdf_url", "TEXT NULL");
      await ensureCol("project_certificates", "is_revoked", "TINYINT(1) NOT NULL DEFAULT 0");
      await ensureCol("project_certificates", "revoked_at", "DATETIME NULL");
      await ensureCol("project_certificates", "revoked_by", "VARCHAR(64) NULL");
      await ensureCol("project_certificates", "revoked_reason", "TEXT NULL");
      await ensureIndex(
        "project_certificates",
        "uq_pcert_sub_type",
        "ALTER TABLE project_certificates ADD UNIQUE KEY uq_pcert_sub_type (submission_id, certificate_type)"
      ).catch(() => {});

      // 9. project_notifications
      await dbQuery(`
        CREATE TABLE IF NOT EXISTS project_notifications (
          id VARCHAR(64) NOT NULL PRIMARY KEY,
          user_id VARCHAR(64) NULL,
          audience VARCHAR(32) NOT NULL DEFAULT 'student',
          project_id VARCHAR(36) NULL,
          submission_id VARCHAR(36) NULL,
          title VARCHAR(255) NOT NULL,
          message TEXT NOT NULL,
          notif_type VARCHAR(64) NOT NULL,
          link VARCHAR(255) NULL,
          is_read TINYINT(1) NOT NULL DEFAULT 0,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          KEY idx_pn_user (user_id),
          KEY idx_pn_aud (audience),
          KEY idx_pn_created (created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      // 10. Seed all 17 project_domains (idempotent)
      const domainIdBySlug = new Map<string, string>();
      for (const dom of PROJECT_DOMAINS_SEED) {
        const existing = await dbQuery<{ id: string }>(
          "SELECT id FROM project_domains WHERE slug = ? LIMIT 1",
          [dom.slug]
        );
        if (existing.rows.length > 0) {
          domainIdBySlug.set(dom.slug, existing.rows[0].id);
        } else {
          const newId = crypto.randomUUID();
          await dbQuery(
            `INSERT INTO project_domains (id, slug, name, description, icon, accent_color, display_order, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
            [newId, dom.slug, dom.name, dom.description, dom.icon, dom.accentColor, dom.displayOrder]
          );
          domainIdBySlug.set(dom.slug, newId);
        }
      }

      // 11. Backfill existing legacy project_challenges domain_slug / domain_id without losing existing records
      const legacyRows = await dbQuery<{ id: string; industry: string; domain_slug: string | null; business_background: string | null; summary: string | null }>(
        "SELECT id, industry, domain_slug, business_background, summary FROM project_challenges WHERE domain_slug IS NULL OR domain_slug = ''"
      );
      for (const row of legacyRows.rows || []) {
        const mappedSlug = mapLegacyIndustryToDomainSlug(row.industry);
        const mappedId = domainIdBySlug.get(mappedSlug) || null;
        await dbQuery(
          `UPDATE project_challenges
           SET domain_slug = ?, domain_id = ?, summary = COALESCE(summary, business_background),
               evaluation_criteria_json = COALESCE(evaluation_criteria_json, ?)
           WHERE id = ?`,
          [mappedSlug, mappedId, JSON.stringify(DEFAULT_PROJECT_EVAL_CRITERIA), row.id]
        );
      }

      // 12. Backfill existing project_submissions into project_enrollments (non-destructive)
      await dbQuery(`
        INSERT IGNORE INTO project_enrollments (id, project_id, user_id, status, progress_percent, enrolled_at, started_at, submitted_at)
        SELECT
          UUID(),
          ps.project_id,
          ps.user_id,
          CASE
            WHEN ps.status = 'pending' AND (ps.github_url IS NULL OR ps.github_url = '' OR ps.github_url = 'pending_submission') THEN 'in_progress'
            WHEN ps.status = 'pending' THEN 'submitted'
            ELSE ps.status
          END,
          CASE
            WHEN ps.status = 'approved' THEN 100
            WHEN ps.status IN ('submitted', 'under_review') THEN 80
            WHEN ps.status = 'revision_required' THEN 60
            ELSE 25
          END,
          COALESCE(ps.created_at, NOW()),
          COALESCE(ps.created_at, NOW()),
          ps.submitted_at
        FROM project_submissions ps
        WHERE ps.project_id IS NOT NULL AND ps.user_id IS NOT NULL
      `).catch(() => {});

      // 13. Seed 51 structured project challenges (3 per domain x 17 domains), preserving any existing records
      const seeds = generate51ProjectChallenges();
      for (const p of seeds) {
        const existing = await dbQuery<{ id: string }>(
          "SELECT id FROM project_challenges WHERE project_id = ? LIMIT 1",
          [p.projectId]
        );
        if (existing.rows.length > 0) continue;

        const domainId = domainIdBySlug.get(p.domainSlug) || null;
        await dbQuery(
          `INSERT INTO project_challenges (
            id, project_id, domain_id, domain_slug, title, industry, difficulty,
            summary, business_background, problem_statement,
            objectives_json, business_requirements, functional_requirements,
            optional_features_json, technical_requirements, expected_deliverables,
            guidelines_json, submission_requirements_json,
            evaluation_criteria, evaluation_criteria_json,
            technologies, resources, min_duration, estimated_duration,
            tier, passing_score, skill_assessment_min_score, is_published, is_archived,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, NOW(3), NOW(3))`,
          [
            crypto.randomUUID(),
            p.projectId,
            domainId,
            p.domainSlug,
            p.title,
            p.industry,
            p.difficulty,
            p.summary,
            p.businessBackground,
            p.problemStatement,
            JSON.stringify(p.objectives),
            JSON.stringify(p.requiredFeatures),
            JSON.stringify(p.requiredFeatures),
            JSON.stringify(p.optionalFeatures),
            JSON.stringify(p.technicalRequirements),
            JSON.stringify(p.submissionRequirements),
            JSON.stringify(p.guidelines),
            JSON.stringify(p.submissionRequirements),
            JSON.stringify(DEFAULT_PROJECT_EVAL_CRITERIA.map((c) => `${c.label} (${c.max} marks)`)),
            JSON.stringify(DEFAULT_PROJECT_EVAL_CRITERIA),
            JSON.stringify(p.technologies),
            JSON.stringify([]),
            14,
            p.estimatedDuration,
            p.difficulty === "beginner" ? "1" : p.difficulty === "intermediate" ? "2" : "3",
            p.passingScore ?? DEFAULT_PASSING_SCORE,
            p.skillAssessmentMinScore ?? DEFAULT_SKILL_PASSING_SCORE,
          ]
        );
      }
    } catch (err) {
      projectsSchemaPromise = null;
      throw err;
    }
  })();

  return projectsSchemaPromise;
}
