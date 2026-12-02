import { createServerFn } from "@tanstack/react-start";

// ==========================================================
// CLIENT ATTRIBUTION STORAGE HELPERS (?ref=...&platform=...&c=...)
// ==========================================================

export const REFERRAL_ATTRIBUTION_KEY = "skyrovix_ref_attribution";

export interface StoredReferralAttribution {
  referralCode?: string | null;
  campaignSlug?: string | null;
  sourcePlatform?: string | null;
  attributionToken?: string | null;
  landingUrl?: string | null;
  capturedAt: string;
  expiresAt?: string | null;
}

export function getStoredReferralAttribution(): StoredReferralAttribution | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(REFERRAL_ATTRIBUTION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredReferralAttribution;
    const expiryMs = parsed.expiresAt
      ? new Date(parsed.expiresAt).getTime()
      : parsed.capturedAt
      ? new Date(parsed.capturedAt).getTime() + 30 * 24 * 60 * 60 * 1000
      : null;
    if (expiryMs && Date.now() > expiryMs) {
      localStorage.removeItem(REFERRAL_ATTRIBUTION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveReferralAttribution(attr: Omit<StoredReferralAttribution, "capturedAt">) {
  if (typeof window === "undefined") return;
  if (!attr.referralCode && !attr.campaignSlug && !attr.attributionToken) return;
  try {
    const existing = getStoredReferralAttribution();
    // First-valid-touch: preserve existing valid attribution unless updating token/details for same code
    if (
      existing?.referralCode &&
      attr.referralCode &&
      existing.referralCode.toUpperCase() !== attr.referralCode.trim().toUpperCase()
    ) {
      return;
    }
    const payload: StoredReferralAttribution = {
      referralCode: attr.referralCode?.trim().toUpperCase() || existing?.referralCode || null,
      campaignSlug: attr.campaignSlug?.trim() || existing?.campaignSlug || null,
      sourcePlatform: attr.sourcePlatform?.trim().toLowerCase() || existing?.sourcePlatform || null,
      attributionToken: attr.attributionToken?.trim() || existing?.attributionToken || null,
      landingUrl: attr.landingUrl || existing?.landingUrl || null,
      capturedAt: existing?.capturedAt || new Date().toISOString(),
      expiresAt: attr.expiresAt || existing?.expiresAt || null,
    };
    localStorage.setItem(REFERRAL_ATTRIBUTION_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors in private browsing
  }
}

export function clearStoredReferralAttribution() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(REFERRAL_ATTRIBUTION_KEY);
  } catch {
    // Ignore
  }
}

// ==========================================================
// STUDENT RPCs
// ==========================================================

export const getEarnLearnDashboardFn = createServerFn({ method: "POST" })
  .validator((d: any) => d as { userId: string; fullName?: string })
  .handler(async ({ data }) => {
    const { getEarnLearnDashboardServer } = await import("@/lib/earn-learn.server");
    return getEarnLearnDashboardServer(data.userId, data.fullName);
  });

export const trackReferralClickFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
        referralCode?: string | null;
        campaignSlug?: string | null;
        sourcePlatform?: string | null;
        landingUrl?: string | null;
      }
  )
  .handler(async ({ data }) => {
    const { trackReferralClickServer } = await import("@/lib/earn-learn.server");
    return trackReferralClickServer(data);
  });

export const attachReferralAfterSignupFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
        referredUserId: string;
        referredEmail?: string | null;
        referredPhone?: string | null;
        referredName?: string | null;
        referralCode?: string | null;
        campaignSlug?: string | null;
        sourcePlatform?: string | null;
        attributionToken?: string | null;
        landingUrl?: string | null;
      }
  )
  .handler(async ({ data }) => {
    const { attachReferralAfterSignupServer } = await import("@/lib/earn-learn.server");
    return attachReferralAfterSignupServer(data);
  });

export const evaluateCheckoutDiscountFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
        code?: string | null;
        loyaltyTierId?: string | null;
        userId?: string | null;
        target: "internship" | "course" | "certificate" | "premium_plan" | "application";
        originalAmount: number;
        domainOrCourseSlug?: string | null;
      }
  )
  .handler(async ({ data }) => {
    const { evaluateCheckoutDiscountServer } = await import("@/lib/earn-learn.server");
    return evaluateCheckoutDiscountServer(data);
  });

export const submitSocialPromotionFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
        userId: string;
        platform: "linkedin" | "instagram";
        postUrl?: string | null;
        screenshotUrl?: string | null;
        captionNotes?: string | null;
      }
  )
  .handler(async ({ data }) => {
    const { submitSocialPromotionServer } = await import("@/lib/earn-learn.server");
    return submitSocialPromotionServer(data);
  });

export const redeemRewardFn = createServerFn({ method: "POST" })
  .validator((d: any) => d as { userId: string; rewardId: string; studentNote?: string })
  .handler(async ({ data }) => {
    const { redeemRewardServer } = await import("@/lib/earn-learn.server");
    return redeemRewardServer(data);
  });

export const submitPointsClaimRequestFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
        userId: string;
        pointsToClaim: number;
        rewardTitle: string;
        studentNote?: string;
      }
  )
  .handler(async ({ data }) => {
    const { submitPointsClaimRequestServer } = await import("@/lib/earn-learn.server");
    return submitPointsClaimRequestServer(data);
  });

// ==========================================================
// ADMIN RPCs
// ==========================================================

export const getAdminEarnLearnOverviewFn = createServerFn({ method: "POST" })
  .validator((d: any) => d as { adminId: string })
  .handler(async ({ data }) => {
    const { getAdminEarnLearnOverviewServer } = await import("@/lib/earn-learn.server");
    return getAdminEarnLearnOverviewServer(data.adminId);
  });

export const adminReviewReferralFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
        adminId: string;
        referralId: string;
        action: "approve_credit" | "reject" | "flag_suspicious" | "unflag";
        reason?: string;
      }
  )
  .handler(async ({ data }) => {
    const { adminReviewReferralServer } = await import("@/lib/earn-learn.server");
    return adminReviewReferralServer(data);
  });

export const adminReviewSocialPromotionFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
        adminId: string;
        promotionId: string;
        action: "approve" | "reject";
        rejectionReason?: string;
      }
  )
  .handler(async ({ data }) => {
    const { adminReviewSocialPromotionServer } = await import("@/lib/earn-learn.server");
    return adminReviewSocialPromotionServer(data);
  });

export const adminAdjustStudentPointsFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
        adminId: string;
        userId: string;
        mode: "credit" | "deduct";
        points: number;
        reason: string;
      }
  )
  .handler(async ({ data }) => {
    const { adminAdjustStudentPointsServer } = await import("@/lib/earn-learn.server");
    return adminAdjustStudentPointsServer(data);
  });

export const adminReviewRewardClaimFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
        adminId: string;
        claimId: string;
        status: "approved" | "rejected" | "completed";
        adminNote?: string;
      }
  )
  .handler(async ({ data }) => {
    const { adminReviewRewardClaimServer } = await import("@/lib/earn-learn.server");
    return adminReviewRewardClaimServer(data);
  });

export const adminSaveEarnLearnSettingsFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
        adminId: string;
        settings: Record<string, any>;
      }
  )
  .handler(async ({ data }) => {
    const { adminSaveEarnLearnSettingsServer } = await import("@/lib/earn-learn.server");
    return adminSaveEarnLearnSettingsServer(data);
  });

export const adminUpsertRewardFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
        adminId: string;
        id?: string;
        title: string;
        category: string;
        description: string;
        pointsRequired: number;
        discountPct: number;
        stockCount: number;
        imageBadge?: string;
        isActive: boolean;
      }
  )
  .handler(async ({ data }) => {
    const { adminUpsertRewardServer } = await import("@/lib/earn-learn.server");
    return adminUpsertRewardServer(data);
  });

export const adminDeleteRewardFn = createServerFn({ method: "POST" })
  .validator((d: any) => d as { adminId: string; id: string })
  .handler(async ({ data }) => {
    const { adminDeleteRewardServer } = await import("@/lib/earn-learn.server");
    return adminDeleteRewardServer(data);
  });

export const adminUpsertDiscountCampaignFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
        adminId: string;
        id?: string;
        name: string;
        tierLevel: string;
        discountPct: number;
        requiredPoints: number;
        requiredReferrals: number;
        appliesTo: string;
        maxRedemptionsPerUser: number;
        expiresAt?: string | null;
        isActive: boolean;
      }
  )
  .handler(async ({ data }) => {
    const { adminUpsertDiscountCampaignServer } = await import("@/lib/earn-learn.server");
    return adminUpsertDiscountCampaignServer(data);
  });

export const adminReverseTransactionFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
        adminId: string;
        txId: string;
        reason: string;
      }
  )
  .handler(async ({ data }) => {
    const { adminReverseTransactionServer } = await import("@/lib/earn-learn.server");
    return adminReverseTransactionServer(data);
  });

export const adminRevokeVoucherFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
        adminId: string;
        voucherId: string;
        reason: string;
      }
  )
  .handler(async ({ data }) => {
    const { adminRevokeVoucherServer } = await import("@/lib/earn-learn.server");
    return adminRevokeVoucherServer(data);
  });

export const adminUpsertBadgeThresholdFn = createServerFn({ method: "POST" })
  .validator(
    (d: any) =>
      d as {
        adminId: string;
        badgeKey: string;
        thresholdValue: number;
        isActive: boolean;
      }
  )
  .handler(async ({ data }) => {
    const { adminUpsertBadgeThresholdServer } = await import("@/lib/earn-learn.server");
    return adminUpsertBadgeThresholdServer(data);
  });

export const adminDeleteDiscountCampaignFn = createServerFn({ method: "POST" })
  .validator((d: any) => d as { adminId: string; id: string })
  .handler(async ({ data }) => {
    const { adminDeleteDiscountCampaignServer } = await import("@/lib/earn-learn.server");
    return adminDeleteDiscountCampaignServer(data);
  });
