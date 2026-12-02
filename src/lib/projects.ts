import { createServerFn } from "@tanstack/react-start";

export interface ProjectEvalCriterion {
  key: string;
  label: string;
  max: number;
}

export interface ProjectDomainItem {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  accent_color: string | null;
  display_order: number;
  is_active: boolean | number;
  project_count?: number;
}

export interface ProjectChallengeItem {
  id: string;
  project_id: string;
  domain_id: string | null;
  domain_slug: string;
  domain_name: string;
  title: string;
  industry: string;
  difficulty: "beginner" | "intermediate" | "advanced" | "expert" | string;
  estimated_duration: string;
  summary: string;
  business_background: string;
  problem_statement: string;
  objectives: string[];
  required_features: string[];
  optional_features: string[];
  technical_requirements: string[];
  guidelines: string[];
  submission_requirements: string[];
  evaluation_criteria: ProjectEvalCriterion[];
  technologies: string[];
  resources: Array<{ name: string; url: string }>;
  passing_score: number;
  skill_assessment_min_score: number;
  is_published: boolean;
  is_archived: boolean;
}

export interface ProjectCertificateItem {
  id: string;
  cert_id: string;
  certificate_type: "project_completion" | "skill_achievement";
  submission_id: string;
  user_id: string;
  project_id: string;
  participant_name: string;
  project_title: string;
  industry: string;
  difficulty?: string | null;
  technologies: string[];
  evaluated_skills: string[];
  achievement_level?: string | null;
  final_score: number;
  completion_date: string;
  issued_at: string;
  verification_hash?: string | null;
  verification_url?: string | null;
  is_revoked: boolean;
  revoked_at?: string | null;
  revoked_reason?: string | null;
}

export const listProjectCatalogFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      (d || {}) as {
        domain?: string;
        difficulty?: string;
        search?: string;
        tech?: string;
      }
  )
  .handler(async ({ data }) => {
    const { listProjectCatalogServer } = await import("./projects.server");
    return await listProjectCatalogServer(data);
  });

export const getProjectDetailFn = createServerFn({ method: "POST" })
  .validator((d: any) => d as { id: string })
  .handler(async ({ data }) => {
    const { getProjectDetailServer } = await import("./projects.server");
    return await getProjectDetailServer(data.id);
  });

export const enrollInProjectFn = createServerFn({ method: "POST" })
  .validator((d: any) => d as { projectId: string })
  .handler(async ({ data }) => {
    const { enrollInProjectServer } = await import("./projects.server");
    return await enrollInProjectServer(data.projectId);
  });

export const getMyProjectsDashboardFn = createServerFn({ method: "GET" })
  .handler(async () => {
    const { getMyProjectsDashboardServer } = await import("./projects.server");
    return await getMyProjectsDashboardServer();
  });

export const submitProjectWorkFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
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
  )
  .handler(async ({ data }) => {
    const { submitProjectWorkServer } = await import("./projects.server");
    return await submitProjectWorkServer(data);
  });

export const markProjectNotificationsReadFn = createServerFn({ method: "POST" })
  .validator((d: any) => (d || {}) as { ids?: string[] })
  .handler(async ({ data }) => {
    const { markProjectNotificationsReadServer } = await import("./projects.server");
    return await markProjectNotificationsReadServer(data?.ids);
  });

export const getAdminProjectManagementDataFn = createServerFn({ method: "GET" })
  .handler(async () => {
    const { getAdminProjectManagementDataServer } = await import("./projects.server");
    return await getAdminProjectManagementDataServer();
  });

export const upsertProjectDomainFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
        id?: string;
        slug: string;
        name: string;
        description?: string;
        icon?: string;
        accentColor?: string;
        displayOrder?: number;
        isActive?: boolean;
      }
  )
  .handler(async ({ data }) => {
    const { upsertProjectDomainServer } = await import("./projects.server");
    return await upsertProjectDomainServer(data);
  });

export const upsertProjectChallengeFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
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
        evaluationCriteria: ProjectEvalCriterion[];
        passingScore: number;
        skillAssessmentMinScore: number;
        isPublished: boolean;
      }
  )
  .handler(async ({ data }) => {
    const { upsertProjectChallengeServer } = await import("./projects.server");
    return await upsertProjectChallengeServer(data);
  });

export const archiveProjectChallengeFn = createServerFn({ method: "POST" })
  .validator((d: any) => d as { projectId: string; archive?: boolean })
  .handler(async ({ data }) => {
    const { archiveProjectChallengeServer } = await import("./projects.server");
    return await archiveProjectChallengeServer(data.projectId, data.archive ?? true);
  });

export const startProjectReviewFn = createServerFn({ method: "POST" })
  .validator((d: any) => d as { submissionId: string })
  .handler(async ({ data }) => {
    const { startProjectReviewServer } = await import("./projects.server");
    return await startProjectReviewServer(data.submissionId);
  });

export const evaluateProjectSubmissionFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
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
  )
  .handler(async ({ data }) => {
    const { evaluateProjectSubmissionServer } = await import("./projects.server");
    return await evaluateProjectSubmissionServer(data);
  });

export const issueProjectCertificateIndependentFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
        submissionId: string;
        certificateType: "project_completion" | "skill_achievement";
        evaluatedSkills?: string[];
        achievementLevel?: string;
        skillAssessmentScore?: number;
      }
  )
  .handler(async ({ data }) => {
    const { issueProjectCertificateIndependentServer } = await import("./projects.server");
    return await issueProjectCertificateIndependentServer(data);
  });

export const revokeProjectCertificateFn = createServerFn({ method: "POST" })
  .validator((d: any) => d as { certId: string; reason: string })
  .handler(async ({ data }) => {
    const { revokeProjectCertificateServer } = await import("./projects.server");
    return await revokeProjectCertificateServer(data.certId, data.reason);
  });
