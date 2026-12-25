import { dbQuery } from "./db.server";
import { DOMAINS, PRICING } from "./constants";

export interface PublicPlatformStats {
  studentsEnrolled: number;
  studentsEnrolledDisplay: string;
  internshipDomains: number;
  internshipDomainsDisplay: string;
  projectsAvailable: number;
  projectsAvailableDisplay: string;
  averageRating: string | null;
  totalReviews: number;
  collegesCount: number;
  collegesCountDisplay: string;
  certificatesIssued: number;
  certificatesIssuedDisplay: string;
  completionRate: number | null;
  completionRateDisplay: string | null;
}

export async function getPublicPlatformStatsServer(): Promise<PublicPlatformStats> {
  try {
    const [countsRes, ratingRes, collegesRes, completionRes] = await Promise.all([
      dbQuery(`
        SELECT
          (SELECT COUNT(*) FROM users) AS users_count,
          (SELECT COUNT(*) FROM project_challenges WHERE is_published = 1) AS projects_count,
          (
            (SELECT COUNT(*) FROM certificates) +
            (SELECT COUNT(*) FROM course_certificates) +
            (SELECT COUNT(*) FROM project_certificates)
          ) AS certs_count
      `),
      dbQuery(`
        SELECT COUNT(*) AS total_reviews, AVG(rating) AS avg_rating
        FROM reviews
        WHERE status = 'approved'
      `),
      dbQuery(`
        SELECT COUNT(DISTINCT LOWER(TRIM(c))) AS colleges_count
        FROM (
          SELECT college AS c FROM applications WHERE college IS NOT NULL AND TRIM(college) != ''
          UNION
          SELECT college AS c FROM profiles WHERE college IS NOT NULL AND TRIM(college) != ''
        ) AS colleges_union
      `),
      dbQuery(`
        SELECT
          COUNT(*) AS total_apps,
          SUM(CASE WHEN status = 'completed' OR all_tasks_verified = 1 THEN 1 ELSE 0 END) AS completed_apps
        FROM applications
      `),
    ]);

    const counts = countsRes.rows[0] || {};
    const ratingRow = ratingRes.rows[0] || {};
    const collegesRow = collegesRes.rows[0] || {};
    const compRow = completionRes.rows[0] || {};

    const studentsEnrolled = Number(counts.users_count || 0);
    const internshipDomains = DOMAINS.length;
    const projectsAvailable = Number(counts.projects_count || 0);
    const totalReviews = Number(ratingRow.total_reviews || 0);
    const averageRating =
      totalReviews > 0 && ratingRow.avg_rating !== null
        ? `${Number(ratingRow.avg_rating).toFixed(1)}/5`
        : null;
    const collegesCount = Number(collegesRow.colleges_count || 0);
    const certificatesIssued = Number(counts.certs_count || 0);
    const totalApps = Number(compRow.total_apps || 0);
    const completedApps = Number(compRow.completed_apps || 0);
    const completionRate =
      totalApps > 0 ? Math.round((completedApps / totalApps) * 100) : null;

    return {
      studentsEnrolled,
      studentsEnrolledDisplay: studentsEnrolled.toLocaleString(),
      internshipDomains,
      internshipDomainsDisplay: String(internshipDomains),
      projectsAvailable,
      projectsAvailableDisplay: projectsAvailable.toLocaleString(),
      averageRating,
      totalReviews,
      collegesCount,
      collegesCountDisplay: collegesCount.toLocaleString(),
      certificatesIssued,
      certificatesIssuedDisplay: certificatesIssued.toLocaleString(),
      completionRate,
      completionRateDisplay: completionRate !== null ? `${completionRate}%` : null,
    };
  } catch (err: any) {
    console.warn("[PlatformStats] Failed to query DB stats:", err?.message);
    return {
      studentsEnrolled: 0,
      studentsEnrolledDisplay: "0",
      internshipDomains: DOMAINS.length,
      internshipDomainsDisplay: String(DOMAINS.length),
      projectsAvailable: 0,
      projectsAvailableDisplay: "0",
      averageRating: null,
      totalReviews: 0,
      collegesCount: 0,
      collegesCountDisplay: "0",
      certificatesIssued: 0,
      certificatesIssuedDisplay: "0",
      completionRate: null,
      completionRateDisplay: null,
    };
  }
}

export interface PublicPricingInfo {
  applicationFee: number;
  certificateFee: { standard: number; premium: number };
  durationsMonths: readonly number[];
  first100Available: boolean;
  first100Remaining: number;
  first100Cap: number;
}

export async function getPublicPricingServer(): Promise<PublicPricingInfo> {
  const cap = PRICING.first100.maxRedemptions;
  try {
    const res = await dbQuery(
      `SELECT c.is_active, c.max_uses, c.current_uses,
              (SELECT COUNT(*) FROM public.coupon_redemptions cr WHERE cr.coupon_id = c.id) AS redemption_count
       FROM public.coupons c
       WHERE UPPER(c.code) = 'FIRST100'
       LIMIT 1`
    );
    if (!res.rows || res.rows.length === 0) {
      return {
        applicationFee: PRICING.applicationFee,
        certificateFee: PRICING.certificateFee,
        durationsMonths: PRICING.internshipDurationsMonths,
        first100Available: false,
        first100Remaining: 0,
        first100Cap: cap,
      };
    }
    const row = res.rows[0];
    const effectiveCap = Number(row.max_uses || 0) > 0 ? Math.min(Number(row.max_uses), cap) : cap;
    const used = Math.max(Number(row.current_uses || 0), Number(row.redemption_count || 0));
    const remaining = Math.max(0, effectiveCap - used);
    return {
      applicationFee: PRICING.applicationFee,
      certificateFee: PRICING.certificateFee,
      durationsMonths: PRICING.internshipDurationsMonths,
      first100Available: Boolean(row.is_active) && remaining > 0,
      first100Remaining: remaining,
      first100Cap: effectiveCap,
    };
  } catch {
    return {
      applicationFee: PRICING.applicationFee,
      certificateFee: PRICING.certificateFee,
      durationsMonths: PRICING.internshipDurationsMonths,
      first100Available: false,
      first100Remaining: 0,
      first100Cap: cap,
    };
  }
}
