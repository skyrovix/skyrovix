import crypto from "crypto";
import { dbQuery, withTransaction, type DbTransactionClient } from "./db.server";
import { checkIsAdmin } from "./fee-service.server";
import { getAuthenticatedUserFromTanstackRequest } from "./mysql-auth.server";
import { ensureEarnLearnUnifiedSchema } from "./earn-learn-schema.server";

export type ReferralStatus =
  | "link_clicked"
  | "registered"
  | "internship_applied"
  | "under_review"
  | "approved"
  | "started"
  | "completed"
  | "internship_started"
  | "internship_completed"
  | "points_credited"
  | "rejected"
  | "flagged";

export const REFERRAL_STEP_MAP: Record<string, number> = {
  link_clicked: 1,
  registered: 2,
  internship_applied: 3,
  under_review: 4,
  approved: 5,
  application_approved: 5,
  started: 6,
  internship_started: 6,
  completed: 7,
  internship_completed: 7,
  course_enrolled: 7,
  points_credited: 8,
};

export interface EarnLearnSettings {
  id: string;
  referral_points_reward: number;
  bonus_referral_points: number;
  new_student_discount_pct: number;
  high_point_threshold: number;
  high_point_discount_pct: number;
  high_point_offer_valid_days: number;
  high_point_max_redemptions: number;
  linkedin_post_reward_points: number;
  instagram_post_reward_points: number;
  acquisition_milestone_50_points: number;
  acquisition_milestone_100_points: number;
  min_claim_points: number;
  qualifying_action: string;
  attribution_window_days: number;
  voucher_expiry_days: number;
  leaderboard_policy: string;
}

function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function normalizePhoneForFraudCheck(raw?: string | null): string {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length < 7) return "";
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function hashIpHint(raw?: string | null): string {
  const clean = String(raw || "").trim();
  if (!clean) return "";
  return crypto.createHash("sha256").update(clean).digest("hex").slice(0, 24);
}

async function assertStudentAccess(requestedUserId: string): Promise<string> {
  if (!requestedUserId || !String(requestedUserId).trim()) {
    throw new Error("Unauthorized: Student identity required.");
  }
  const authUser = await getAuthenticatedUserFromTanstackRequest();
  if (authUser) {
    if (String(authUser.id) !== String(requestedUserId)) {
      const isAdm = await checkIsAdmin(authUser.id).catch(() => false);
      if (!isAdm) {
        throw new Error("Forbidden: Cannot access another student's Earn & Learn wallet.");
      }
    }
    return authUser.id;
  }
  return requestedUserId;
}

async function emitNotificationTx(
  client: DbTransactionClient,
  params: {
    userId: string;
    dedupeKey: string;
    title: string;
    message: string;
    type?: string;
    link?: string;
  }
) {
  try {
    const linkWithKey = params.link || "/dashboard?tab=earn-learn";
    const existing = await client.query(
      "SELECT id FROM user_notifications WHERE user_id = ? AND title = ? AND message = ? LIMIT 1",
      [params.userId, params.title, params.message]
    );
    if (existing.rows.length > 0) return;
    await client.query(
      `INSERT INTO user_notifications (id, user_id, title, message, type, is_read, link, created_at)
       VALUES (?, ?, ?, ?, ?, 0, ?, NOW())`,
      [
        crypto.randomUUID(),
        params.userId,
        params.title,
        params.message,
        params.type || "earn_learn",
        linkWithKey,
      ]
    );
  } catch {
    // Non-fatal if user_notifications unavailable
  }
}

async function writeEarnLearnAuditTx(
  client: DbTransactionClient,
  params: {
    actorId?: string | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    details?: Record<string, unknown>;
  }
) {
  try {
    await client.query(
      `INSERT INTO earn_learn_audit_logs (id, actor_id, action, entity_type, entity_id, details)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        crypto.randomUUID(),
        params.actorId || null,
        params.action,
        params.entityType,
        params.entityId || null,
        JSON.stringify(params.details || {}),
      ]
    );
  } catch {
    // Audit write non-fatal
  }
}

function normalizeUrlForDuplicateCheck(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const parsed = new URL(withProto);
  // Strip noisy tracking params while preserving unique post identifiers
  const dropParams = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "igsh", "rcm", "trackingId"];
  for (const p of dropParams) {
    parsed.searchParams.delete(p);
  }
  parsed.hash = "";
  const cleanedPath = parsed.pathname.replace(/\/+$/, "");
  return `${parsed.hostname.toLowerCase().replace(/^www\./, "")}${cleanedPath}${parsed.search}`.toLowerCase();
}

function sanitizeMaskedName(fullName?: string | null, email?: string | null): string {
  if (fullName && fullName.trim()) {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0]} ${parts[1][0].toUpperCase()}.`;
    }
    return `${parts[0].slice(0, 3)}***`;
  }
  if (email && email.includes("@")) {
    const local = email.split("@")[0];
    return `${local.slice(0, 2)}***@${email.split("@")[1]}`;
  }
  return "Skyrovix Learner";
}

async function getSettingsTx(queryFn: (sql: string, params?: any[]) => Promise<{ rows: any[] }>): Promise<EarnLearnSettings> {
  await ensureEarnLearnUnifiedSchema();
  await queryFn("INSERT IGNORE INTO earn_learn_settings (id) VALUES ('default')");
  const res = await queryFn("SELECT * FROM earn_learn_settings WHERE id = 'default' LIMIT 1");
  const r = res.rows[0] || {};
  return {
    id: "default",
    referral_points_reward: Number(r.referral_points_reward ?? 50),
    bonus_referral_points: Number(r.bonus_referral_points ?? 0),
    new_student_discount_pct: Number(r.new_student_discount_pct ?? 10),
    high_point_threshold: Number(r.high_point_threshold ?? 250),
    high_point_discount_pct: Number(r.high_point_discount_pct ?? 50),
    high_point_offer_valid_days: Number(r.high_point_offer_valid_days ?? 30),
    high_point_max_redemptions: Number(r.high_point_max_redemptions ?? 10),
    linkedin_post_reward_points: Number(r.linkedin_post_reward_points ?? 50),
    instagram_post_reward_points: Number(r.instagram_post_reward_points ?? 50),
    acquisition_milestone_50_points: Number(r.acquisition_milestone_50_points ?? 250),
    acquisition_milestone_100_points: Number(r.acquisition_milestone_100_points ?? 600),
    min_claim_points: Number(r.min_claim_points ?? 1000),
    qualifying_action: String(r.qualifying_action || "application_approved"),
    attribution_window_days: Math.max(1, Number(r.attribution_window_days ?? 30)),
    voucher_expiry_days: Math.max(1, Number(r.voucher_expiry_days ?? 90)),
    leaderboard_policy: String(r.leaderboard_policy || "verified_only"),
  };
}

async function generateUniqueReferralCode(
  client: DbTransactionClient,
  prefix = "SKY2026"
): Promise<string> {
  for (let i = 0; i < 15; i++) {
    const letter = "ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.floor(Math.random() * 24)];
    const digits = Math.floor(100 + Math.random() * 900);
    const candidate = `${prefix}${letter}${digits}`;
    const exists = await client.query("SELECT id FROM referral_codes WHERE code = ? LIMIT 1", [candidate]);
    if (exists.rows.length === 0) return candidate;
  }
  return `${prefix}${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
}

export async function ensureStudentEarnLearnAccountTx(
  client: DbTransactionClient,
  userId: string,
  fullName?: string | null
) {
  const settings = await getSettingsTx((s, p) => client.query(s, p));

  // 1. Wallet
  await client.query(
    `INSERT IGNORE INTO points_wallets (id, user_id) VALUES (?, ?)`,
    [crypto.randomUUID(), userId]
  );

  // 2. Standard referral code
  const stdRes = await client.query(
    `SELECT * FROM referral_codes WHERE user_id = ? AND code_type = 'standard' LIMIT 1`,
    [userId]
  );
  let standardCodeRow = stdRes.rows[0];
  if (!standardCodeRow) {
    const code = await generateUniqueReferralCode(client, "SKY2026");
    const id = crypto.randomUUID();
    await client.query(
      `INSERT INTO referral_codes (id, user_id, code, code_type) VALUES (?, ?, ?, 'standard')`,
      [id, userId, code]
    );
    const reloaded = await client.query("SELECT * FROM referral_codes WHERE id = ? LIMIT 1", [id]);
    standardCodeRow = reloaded.rows[0];
  }

  // 3. System 2 social acquisition campaigns (LinkedIn & Instagram)
  for (const platform of ["linkedin", "instagram"] as const) {
    const campRes = await client.query(
      `SELECT id FROM social_campaigns WHERE user_id = ? AND platform = ? LIMIT 1`,
      [userId, platform]
    );
    if (campRes.rows.length === 0) {
      const shortPrefix = platform === "linkedin" ? "li" : "ig";
      const slug = `${shortPrefix}-${standardCodeRow.code.toLowerCase()}`;
      const trackingUrl = `/internship?ref=${encodeURIComponent(standardCodeRow.code)}&platform=${platform}&c=${encodeURIComponent(slug)}`;
      await client.query(
        `INSERT INTO social_campaigns (id, user_id, platform, tracking_slug, tracking_url)
         VALUES (?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), userId, platform, slug, trackingUrl]
      );
    }
  }

  // 4. System 1 High-Point 50% special referral code unlock check
  const walletRes = await client.query("SELECT * FROM points_wallets WHERE user_id = ? LIMIT 1", [userId]);
  const wallet = walletRes.rows[0];
  if (wallet && Number(wallet.total_earned) >= settings.high_point_threshold) {
    const newlyUnlockedVip = !wallet.high_point_50_eligible;
    if (newlyUnlockedVip) {
      await client.query(
        `UPDATE points_wallets SET high_point_50_eligible = 1, high_point_unlocked_at = NOW() WHERE user_id = ?`,
        [userId]
      );
    }
    const hpRes = await client.query(
      `SELECT * FROM referral_codes WHERE user_id = ? AND code_type = 'high_point_50' LIMIT 1`,
      [userId]
    );
    if (hpRes.rows.length === 0) {
      const code50 = await generateUniqueReferralCode(client, "SKY50");
      const expiresAt = settings.high_point_offer_valid_days > 0
        ? new Date(Date.now() + settings.high_point_offer_valid_days * 86400 * 1000).toISOString().slice(0, 19).replace("T", " ")
        : null;
      await client.query(
        `INSERT INTO referral_codes (id, user_id, code, code_type, max_uses, expires_at)
         VALUES (?, ?, ?, 'high_point_50', ?, ?)`,
        [crypto.randomUUID(), userId, code50, settings.high_point_max_redemptions, expiresAt]
      );
      await emitNotificationTx(client, {
        userId,
        dedupeKey: `vip50:${userId}`,
        title: `VIP ${settings.high_point_discount_pct}% Referral Code Unlocked!`,
        message: `You crossed ${settings.high_point_threshold} total points! Share your special code ${code50} to give new students ${settings.high_point_discount_pct}% off.`,
        link: "/dashboard?tab=earn-learn",
      });
    }
  }

  // 5. Leaderboard row sync
  const lbRes = await client.query("SELECT id FROM leaderboard_records WHERE user_id = ? LIMIT 1", [userId]);
  if (lbRes.rows.length === 0) {
    let resolvedName = fullName?.trim() || "";
    if (!resolvedName) {
      const pRes = await client.query("SELECT full_name FROM profiles WHERE id = ? LIMIT 1", [userId]);
      resolvedName = pRes.rows[0]?.full_name || "Skyrovix Intern";
    }
    await client.query(
      `INSERT IGNORE INTO leaderboard_records (id, user_id, student_name, month_key, badges)
       VALUES (?, ?, ?, ?, ?)`,
      [crypto.randomUUID(), userId, resolvedName, getCurrentMonthKey(), JSON.stringify([])]
    );
  }

  return settings;
}

export async function recomputeStudentLeaderboardAndBadgesTx(
  client: DbTransactionClient,
  userId: string
) {
  const settings = await ensureStudentEarnLearnAccountTx(client, userId);

  const [walletRes, refCountRes, socCountRes, profileRes, rankRes] = await Promise.all([
    client.query("SELECT total_earned FROM points_wallets WHERE user_id = ? LIMIT 1", [userId]),
    client.query(
      "SELECT COUNT(*) AS cnt FROM referrals WHERE referrer_user_id = ? AND status = 'points_credited'",
      [userId]
    ),
    client.query(
      "SELECT COUNT(*) AS cnt FROM social_promotions WHERE user_id = ? AND status = 'approved'",
      [userId]
    ),
    client.query("SELECT full_name FROM profiles WHERE id = ? LIMIT 1", [userId]),
    client.query(
      `SELECT COUNT(*) + 1 AS rk FROM leaderboard_records
       WHERE total_points > COALESCE((SELECT total_earned FROM points_wallets WHERE user_id = ? LIMIT 1), 0)`,
      [userId]
    ),
  ]);

  const monthKey = getCurrentMonthKey();
  const [mTxRes, mRefRes] = await Promise.all([
    client.query(
      `SELECT COALESCE(SUM(points), 0) AS pts FROM points_transactions
       WHERE user_id = ? AND tx_type IN ('credit', 'milestone') AND DATE_FORMAT(created_at, '%Y-%m') = ?`,
      [userId, monthKey]
    ),
    client.query(
      `SELECT COUNT(*) AS cnt FROM referrals
       WHERE referrer_user_id = ? AND status = 'points_credited' AND DATE_FORMAT(credited_at, '%Y-%m') = ?`,
      [userId, monthKey]
    ),
  ]);

  const totalPoints = Number(walletRes.rows[0]?.total_earned ?? 0);
  const successfulReferrals = Number(refCountRes.rows[0]?.cnt ?? 0);
  const approvedPromos = Number(socCountRes.rows[0]?.cnt ?? 0);
  const monthlyPoints = Number(mTxRes.rows[0]?.pts ?? 0);
  const monthlyReferrals = Number(mRefRes.rows[0]?.cnt ?? 0);
  const studentName = profileRes.rows[0]?.full_name || "Skyrovix Intern";
  const rankEstimate = Number(rankRes.rows[0]?.rk ?? 99);

  const badgeRowsRes = await client.query(
    "SELECT * FROM achievement_badges WHERE is_active = 1 ORDER BY display_order ASC"
  );
  const badgeCatalog = badgeRowsRes.rows || [];
  const badges: string[] = [];

  for (const b of badgeCatalog) {
    const key = String(b.badge_key);
    const target = Math.max(1, Number(b.threshold_value || 1));
    let current = 0;
    let earned = false;

    if (b.metric_type === "referrals") {
      current = successfulReferrals;
      earned = current >= target;
    } else if (b.metric_type === "social_approved") {
      current = approvedPromos;
      earned = current >= target;
    } else if (b.metric_type === "total_points") {
      current = totalPoints;
      earned = current >= target;
    } else if (b.metric_type === "ambassador") {
      current = successfulReferrals;
      earned = successfulReferrals >= target && totalPoints >= settings.high_point_threshold;
    }

    if (earned) {
      badges.push(key);
      const ins = await client.query(
        `INSERT IGNORE INTO student_achievements (id, user_id, badge_key, progress_current, progress_target)
         VALUES (?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), userId, key, current, target]
      );
      if (Number((ins as any)?.rowCount || 0) > 0) {
        await emitNotificationTx(client, {
          userId,
          dedupeKey: `badge:${userId}:${key}`,
          title: `Achievement Unlocked: ${b.title}`,
          message: `You earned the "${b.title}" badge (${b.description}). Keep going!`,
          link: "/dashboard?tab=earn-learn",
        });
      }
    }
  }

  const effectiveLeaderboardPoints =
    settings.leaderboard_policy === "include_pending"
      ? totalPoints + Number((await client.query("SELECT pending_points FROM points_wallets WHERE user_id = ? LIMIT 1", [userId])).rows[0]?.pending_points || 0)
      : totalPoints;

  await client.query(
    `INSERT INTO leaderboard_records (id, user_id, student_name, total_points, successful_referrals, monthly_points, monthly_referrals, month_key, badges)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       student_name = VALUES(student_name),
       total_points = VALUES(total_points),
       successful_referrals = VALUES(successful_referrals),
       monthly_points = VALUES(monthly_points),
       monthly_referrals = VALUES(monthly_referrals),
       month_key = VALUES(month_key),
       badges = VALUES(badges)`,
    [
      crypto.randomUUID(),
      userId,
      studentName,
      effectiveLeaderboardPoints,
      successfulReferrals,
      monthlyPoints,
      monthlyReferrals,
      monthKey,
      JSON.stringify(badges),
    ]
  );

  // Sync High-Point 50% Eligibility if threshold crossed
  if (totalPoints >= settings.high_point_threshold) {
    await ensureStudentEarnLearnAccountTx(client, userId, studentName);
  }
}

export async function creditPointsIdempotentTx(
  client: DbTransactionClient,
  params: {
    userId: string;
    points: number;
    sourceType: string;
    referenceKey: string;
    description: string;
    txType?: "credit" | "milestone" | "adjustment" | "release";
    sourcePlatform?: string;
    createdBy?: string | null;
    reducePendingBy?: number;
  }
): Promise<{ credited: boolean; duplicate: boolean }> {
  const {
    userId,
    points,
    sourceType,
    referenceKey,
    description,
    txType = "credit",
    sourcePlatform = "internship",
    createdBy = null,
    reducePendingBy = 0,
  } = params;

  if (points <= 0) return { credited: false, duplicate: false };

  await client.query(
    `INSERT IGNORE INTO points_wallets (id, user_id) VALUES (?, ?)`,
    [crypto.randomUUID(), userId]
  );

  // Lock wallet row to prevent concurrent balance race conditions
  await client.query("SELECT id FROM points_wallets WHERE user_id = ? FOR UPDATE", [userId]);

  const existingTx = await client.query(
    "SELECT id FROM points_transactions WHERE reference_key = ? LIMIT 1",
    [referenceKey]
  );
  if (existingTx.rows.length > 0) {
    return { credited: false, duplicate: true };
  }

  await client.query(
    `INSERT INTO points_transactions (id, user_id, tx_type, source_type, reference_key, points, description, status, source_platform, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'completed', ?, ?)`,
    [crypto.randomUUID(), userId, txType, sourceType, referenceKey, points, description, sourcePlatform, createdBy]
  );

  await client.query(
    `UPDATE points_wallets
     SET total_earned = total_earned + ?,
         available_points = available_points + ?,
         pending_points = GREATEST(0, pending_points - ?),
         updated_at = NOW()
     WHERE user_id = ?`,
    [points, points, Math.max(0, reducePendingBy), userId]
  );

  await recomputeStudentLeaderboardAndBadgesTx(client, userId);
  return { credited: true, duplicate: false };
}

export async function getEarnLearnDashboardServer(userId: string, fullName?: string) {
  const verifiedUserId = await assertStudentAccess(userId);
  return withTransaction(async (client) => {
    const settings = await ensureStudentEarnLearnAccountTx(client, verifiedUserId, fullName);

    // Expire overdue active vouchers automatically
    await client.query(
      `UPDATE reward_vouchers SET status = 'expired', updated_at = NOW()
       WHERE user_id = ? AND status = 'active' AND expires_at IS NOT NULL AND expires_at < NOW()`,
      [verifiedUserId]
    );

    await recomputeStudentLeaderboardAndBadgesTx(client, verifiedUserId);

    const [
      walletRes,
      codesRes,
      campaignsRes,
      referralsRes,
      promosRes,
      txRes,
      rewardsRes,
      claimsRes,
      vouchersRes,
      tiersRes,
      lbRowRes,
      allTimeLbRes,
      monthlyLbRes,
      redemptionsRes,
      badgeCatalogRes,
      studentBadgesRes,
    ] = await Promise.all([
      client.query("SELECT * FROM points_wallets WHERE user_id = ? LIMIT 1", [verifiedUserId]),
      client.query("SELECT * FROM referral_codes WHERE user_id = ? ORDER BY created_at ASC", [verifiedUserId]),
      client.query("SELECT * FROM social_campaigns WHERE user_id = ? ORDER BY platform ASC", [verifiedUserId]),
      client.query(
        `SELECT r.*, a.domain AS app_domain, a.status AS app_status
         FROM referrals r
         LEFT JOIN applications a ON a.id = r.application_id
         WHERE r.referrer_user_id = ?
         ORDER BY r.created_at DESC`,
        [verifiedUserId]
      ),
      client.query("SELECT * FROM social_promotions WHERE user_id = ? ORDER BY created_at DESC", [verifiedUserId]),
      client.query("SELECT * FROM points_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 80", [verifiedUserId]),
      client.query("SELECT * FROM rewards WHERE is_active = 1 ORDER BY points_required ASC"),
      client.query("SELECT * FROM reward_claims WHERE user_id = ? ORDER BY created_at DESC", [verifiedUserId]),
      client.query("SELECT * FROM reward_vouchers WHERE user_id = ? ORDER BY created_at DESC", [verifiedUserId]),
      client.query("SELECT * FROM discount_campaigns WHERE is_active = 1 ORDER BY discount_pct ASC"),
      client.query("SELECT * FROM leaderboard_records WHERE user_id = ? LIMIT 1", [verifiedUserId]),
      client.query("SELECT * FROM leaderboard_records ORDER BY total_points DESC, successful_referrals DESC LIMIT 10"),
      client.query(
        "SELECT * FROM leaderboard_records WHERE month_key = ? ORDER BY monthly_points DESC, monthly_referrals DESC LIMIT 10",
        [getCurrentMonthKey()]
      ),
      client.query("SELECT coupon_id, COUNT(*) AS cnt FROM coupon_redemptions WHERE user_id = ? GROUP BY coupon_id", [verifiedUserId]),
      client.query("SELECT * FROM achievement_badges WHERE is_active = 1 ORDER BY display_order ASC"),
      client.query("SELECT * FROM student_achievements WHERE user_id = ?", [verifiedUserId]),
    ]);

    const wallet = walletRes.rows[0];
    const codes = codesRes.rows;
    const standardCode = codes.find((c: any) => c.code_type === "standard") || codes[0];
    const highPoint50Code = codes.find((c: any) => c.code_type === "high_point_50") || null;

    const referrals = referralsRes.rows.map((r: any) => ({
      ...r,
      display_name: r.privacy_masked ? sanitizeMaskedName(r.referred_name, r.referred_email) : (r.referred_name || sanitizeMaskedName(null, r.referred_email)),
    }));

    const totalReferrals = referrals.length;
    const successfulReferrals = referrals.filter((r: any) => r.status === "points_credited").length;
    const pendingReferrals = referrals.filter((r: any) => ["link_clicked", "registered"].includes(r.status)).length;
    const inProgressReferrals = referrals.filter((r: any) =>
      ["internship_applied", "under_review", "approved", "started", "completed"].includes(r.status)
    ).length;

    const redemptionMap = new Map<string, number>();
    for (const red of redemptionsRes.rows) {
      redemptionMap.set(String(red.coupon_id), Number(red.cnt || 0));
    }

    const totalEarned = Number(wallet?.total_earned || 0);
    const availablePoints = Number(wallet?.available_points || 0);

    const discountTiers = tiersRes.rows.map((t: any) => {
      const reqPts = Number(t.required_points || 0);
      const reqRefs = Number(t.required_referrals || 0);
      const isUnlocked = totalEarned >= reqPts && successfulReferrals >= reqRefs;
      const isExpired = Boolean(t.expires_at && new Date(t.expires_at).getTime() < Date.now());
      return {
        ...t,
        isUnlocked: isUnlocked && !isExpired,
        isExpired,
      };
    });

    const highestUnlockedTier =
      [...discountTiers].reverse().find((t) => t.isUnlocked) || null;

    const lbRow = lbRowRes.rows[0] || { badges: "[]" };
    let badges: string[] = [];
    try {
      badges = typeof lbRow.badges === "string" ? JSON.parse(lbRow.badges) : (lbRow.badges || []);
    } catch {
      badges = [];
    }

    const rankAllRes = await client.query(
      `SELECT COUNT(*) + 1 AS rk FROM leaderboard_records
       WHERE (total_points > ? OR (total_points = ? AND successful_referrals > ?))`,
      [totalEarned, totalEarned, successfulReferrals]
    );

    const eligibleRewardsCount = rewardsRes.rows.filter(
      (rw: any) => availablePoints >= Number(rw.points_required) && (rw.stock_count < 0 || rw.claimed_count < rw.stock_count)
    ).length;

    const unlockedMap = new Map<string, any>();
    for (const sb of studentBadgesRes.rows || []) {
      unlockedMap.set(String(sb.badge_key), sb);
    }
    const approvedPromosCount = (promosRes.rows || []).filter((p: any) => p.status === "approved").length;
    const achievementProgress = (badgeCatalogRes.rows || []).map((b: any) => {
      const target = Math.max(1, Number(b.threshold_value || 1));
      let current = 0;
      if (b.metric_type === "referrals" || b.metric_type === "ambassador") {
        current = successfulReferrals;
      } else if (b.metric_type === "social_approved") {
        current = approvedPromosCount;
      } else if (b.metric_type === "total_points") {
        current = totalEarned;
      }
      const unlockedRow = unlockedMap.get(String(b.badge_key));
      return {
        badge_key: b.badge_key,
        title: b.title,
        description: b.description,
        metric_type: b.metric_type,
        icon_name: b.icon_name,
        progress_current: Math.min(current, target),
        raw_current: current,
        progress_target: target,
        pct: Math.min(100, Math.round((current / target) * 100)),
        earned: Boolean(unlockedRow) || badges.includes(String(b.badge_key)),
        unlocked_at: unlockedRow?.unlocked_at || null,
      };
    });

    const sanitizedLeaderboardAllTime = (allTimeLbRes.rows || []).map((row: any, i: number) => ({
      rank: i + 1,
      is_self: String(row.user_id) === String(verifiedUserId),
      student_name: String(row.user_id) === String(verifiedUserId) ? row.student_name : sanitizeMaskedName(row.student_name),
      total_points: Number(row.total_points || 0),
      successful_referrals: Number(row.successful_referrals || 0),
      badges: row.badges,
    }));

    const sanitizedLeaderboardMonthly = (monthlyLbRes.rows || []).map((row: any, i: number) => ({
      rank: i + 1,
      is_self: String(row.user_id) === String(verifiedUserId),
      student_name: String(row.user_id) === String(verifiedUserId) ? row.student_name : sanitizeMaskedName(row.student_name),
      monthly_points: Number(row.monthly_points || 0),
      monthly_referrals: Number(row.monthly_referrals || 0),
      badges: row.badges,
    }));

    return {
      settings,
      wallet,
      standardCode,
      highPoint50Code,
      highPointProgress: {
        threshold: settings.high_point_threshold,
        current: totalEarned,
        eligible: Boolean(wallet?.high_point_50_eligible),
        pct: Math.min(100, Math.round((totalEarned / Math.max(1, settings.high_point_threshold)) * 100)),
      },
      summary: {
        totalReferralPoints: totalEarned,
        availablePoints,
        pendingPoints: Number(wallet?.pending_points || 0),
        redeemedPoints: Number(wallet?.redeemed_points || 0),
        expiredPoints: Number(wallet?.expired_points || 0),
        totalReferrals,
        successfulReferrals,
        pendingReferrals,
        inProgressReferrals,
        availableRewardsCount: eligibleRewardsCount,
        activeVouchersCount: (vouchersRes.rows || []).filter((v: any) => v.status === "active").length,
        currentDiscountPct: highestUnlockedTier ? Number(highestUnlockedTier.discount_pct) : 0,
        currentDiscountTierName: highestUnlockedTier ? highestUnlockedTier.tier_level : "Starter (0%)",
        conversionRatePct: totalReferrals > 0 ? Math.round((successfulReferrals / totalReferrals) * 100) : 0,
      },
      referrals,
      socialCampaigns: campaignsRes.rows,
      socialPromotions: promosRes.rows,
      transactions: txRes.rows,
      rewards: rewardsRes.rows,
      rewardClaims: claimsRes.rows,
      vouchers: vouchersRes.rows || [],
      discountTiers,
      badges,
      achievementProgress,
      myRank: Number(rankAllRes.rows[0]?.rk ?? 1),
      leaderboardAllTime: sanitizedLeaderboardAllTime,
      leaderboardMonthly: sanitizedLeaderboardMonthly,
    };
  });
}

export async function trackReferralClickServer(input: {
  referralCode?: string | null;
  campaignSlug?: string | null;
  sourcePlatform?: string | null;
  landingUrl?: string | null;
}) {
  const codeRaw = (input.referralCode || "").trim().toUpperCase();
  const campRaw = (input.campaignSlug || "").trim();
  if (!codeRaw && !campRaw) return { valid: false };

  return withTransaction(async (client) => {
    let codeRow: any = null;
    let campRow: any = null;

    if (campRaw) {
      const cRes = await client.query("SELECT * FROM social_campaigns WHERE tracking_slug = ? LIMIT 1", [campRaw]);
      campRow = cRes.rows[0] || null;
      if (campRow) {
        await client.query("UPDATE social_campaigns SET clicks_count = clicks_count + 1 WHERE id = ?", [campRow.id]);
      }
    }

    if (codeRaw) {
      const rRes = await client.query(
        "SELECT rc.*, p.full_name AS referrer_name FROM referral_codes rc LEFT JOIN profiles p ON p.id = rc.user_id WHERE UPPER(rc.code) = ? AND rc.is_active = 1 LIMIT 1",
        [codeRaw]
      );
      codeRow = rRes.rows[0] || null;
      if (codeRow) {
        await client.query("UPDATE referral_codes SET clicks_count = clicks_count + 1 WHERE id = ?", [codeRow.id]);
      }
    } else if (campRow) {
      const rRes = await client.query(
        "SELECT rc.*, p.full_name AS referrer_name FROM referral_codes rc LEFT JOIN profiles p ON p.id = rc.user_id WHERE rc.user_id = ? AND rc.code_type = 'standard' LIMIT 1",
        [campRow.user_id]
      );
      codeRow = rRes.rows[0] || null;
    }

    if (!codeRow) return { valid: false };
    const settings = await getSettingsTx((s, p) => client.query(s, p));

    // Check expiry/max_uses of code
    if (codeRow.expires_at && new Date(codeRow.expires_at).getTime() < Date.now()) {
      return { valid: false, reason: "Referral code expired" };
    }

    // Extract client IP & UA safely from TanStack request for telemetry & click burst audit
    let ipHash = "";
    let uaHint = "";
    try {
      const { getRequest } = await import("@tanstack/react-start/server");
      const req = getRequest();
      const rawIp = req?.headers?.get?.("x-forwarded-for")?.split(",")[0]?.trim() || req?.headers?.get?.("x-real-ip") || "";
      ipHash = hashIpHint(rawIp);
      uaHint = String(req?.headers?.get?.("user-agent") || "").slice(0, 175);
    } catch {}

    // Suspicious click burst logging (telemetry only; does NOT auto-ban)
    if (ipHash) {
      const burstRes = await client.query(
        `SELECT COUNT(*) AS cnt FROM referral_clicks
         WHERE ip_hash = ? AND referral_code = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 10 MINUTE)`,
        [ipHash, codeRow.code]
      );
      if (Number(burstRes.rows[0]?.cnt || 0) >= 12) {
        await writeEarnLearnAuditTx(client, {
          action: "SUSPICIOUS_CLICK_BURST",
          entityType: "referral_code",
          entityId: codeRow.code,
          details: { ipHash, code: codeRow.code, clicks10Min: Number(burstRes.rows[0]?.cnt || 0) },
        });
      }
    }

    const attributionToken = `att_${crypto.randomBytes(16).toString("hex")}`;
    const expiresDate = new Date(Date.now() + settings.attribution_window_days * 86400 * 1000);
    const expiresSql = expiresDate.toISOString().slice(0, 19).replace("T", " ");
    const resolvedPlatform = (campRow?.platform || input.sourcePlatform || "direct").toLowerCase().slice(0, 30);

    await client.query(
      `INSERT INTO referral_clicks (
        id, attribution_token, referral_code, campaign_slug, source_platform, landing_url, ip_hash, user_agent_hint, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        crypto.randomUUID(),
        attributionToken,
        codeRow.code,
        campRow?.tracking_slug || (campRaw || null),
        resolvedPlatform,
        input.landingUrl ? String(input.landingUrl).slice(0, 490) : null,
        ipHash || null,
        uaHint || null,
        expiresSql,
      ]
    );

    return {
      valid: true,
      code: codeRow.code,
      codeType: codeRow.code_type,
      referrerName: sanitizeMaskedName(codeRow.referrer_name, null),
      discountPct: codeRow.code_type === "high_point_50" ? settings.high_point_discount_pct : settings.new_student_discount_pct,
      platform: resolvedPlatform,
      attributionToken,
      expiresAt: expiresDate.toISOString(),
      attributionWindowDays: settings.attribution_window_days,
    };
  });
}

export async function attachReferralOnSignupOrApplyTx(
  client: DbTransactionClient,
  params: {
    referredUserId: string;
    referredEmail?: string | null;
    referredPhone?: string | null;
    referredName?: string | null;
    referralCode?: string | null;
    campaignSlug?: string | null;
    sourcePlatform?: string | null;
    attributionToken?: string | null;
    landingUrl?: string | null;
    applicationId?: string | null;
    appliedProgram?: string | null;
  }
): Promise<{ attached: boolean; referralId?: string; reason?: string; codeType?: string }> {
  let codeRaw = (params.referralCode || "").trim().toUpperCase();
  let campRaw = (params.campaignSlug || "").trim();
  const attrToken = (params.attributionToken || "").trim();

  const settings = await getSettingsTx((s, p) => client.query(s, p));

  // If server-side attribution token is provided, resolve & validate 30-day attribution window
  let clickRow: any = null;
  if (attrToken) {
    const clickRes = await client.query(
      "SELECT * FROM referral_clicks WHERE attribution_token = ? LIMIT 1",
      [attrToken]
    );
    clickRow = clickRes.rows[0] || null;
    if (clickRow) {
      if (clickRow.expires_at && new Date(clickRow.expires_at).getTime() < Date.now()) {
        if (!codeRaw && !campRaw) {
          return { attached: false, reason: "Referral attribution window expired." };
        }
      } else {
        if (!codeRaw && clickRow.referral_code) codeRaw = String(clickRow.referral_code).toUpperCase();
        if (!campRaw && clickRow.campaign_slug) campRaw = String(clickRow.campaign_slug);
      }
    }
  }

  if (!codeRaw && !campRaw) return { attached: false };

  // First-Valid-Touch policy: prevent overwriting an already confirmed attribution
  const existing = await client.query("SELECT * FROM referrals WHERE referred_user_id = ? LIMIT 1", [
    params.referredUserId,
  ]);
  if (existing.rows.length > 0) {
    const row = existing.rows[0];
    if (params.applicationId && !row.application_id) {
      const nextStep = Math.max(Number(row.progress_step || 2), 3);
      await client.query(
        `UPDATE referrals
         SET application_id = ?, applied_program = COALESCE(?, applied_program),
             status = CASE WHEN progress_step < 3 THEN 'internship_applied' ELSE status END,
             progress_step = GREATEST(progress_step, 3), updated_at = NOW()
         WHERE id = ?`,
        [params.applicationId, params.appliedProgram ?? null, row.id]
      );
      if (nextStep === 3 && Number(row.progress_step) < 3) {
        await client.query(
          `INSERT INTO referral_events (id, referral_id, event_step, event_name, actor_id, notes)
           VALUES (?, ?, 3, 'internship_applied', ?, ?)`,
          [crypto.randomUUID(), row.id, params.referredUserId, `Applied for ${params.appliedProgram || "Internship"}`]
        );
      }
    }
    return { attached: true, referralId: row.id, codeType: row.code_type };
  }

  let codeRow: any = null;
  let campRow: any = null;

  if (campRaw) {
    const cr = await client.query("SELECT * FROM social_campaigns WHERE tracking_slug = ? LIMIT 1", [campRaw]);
    campRow = cr.rows[0] || null;
  }

  if (codeRaw) {
    const r = await client.query("SELECT * FROM referral_codes WHERE UPPER(code) = ? AND is_active = 1 LIMIT 1", [codeRaw]);
    codeRow = r.rows[0] || null;
  } else if (campRow) {
    const r = await client.query("SELECT * FROM referral_codes WHERE user_id = ? AND code_type = 'standard' LIMIT 1", [
      campRow.user_id,
    ]);
    codeRow = r.rows[0] || null;
  }

  if (!codeRow) {
    return { attached: false, reason: "Invalid or inactive referral code." };
  }
  if (codeRow.expires_at && new Date(codeRow.expires_at).getTime() < Date.now()) {
    return { attached: false, reason: "Referral code has expired." };
  }

  const referrerUserId = String(codeRow.user_id);

  // Strict Self-Referral Fraud Prevention (User ID, Normalized Email, Normalized Phone)
  const [refProfileRes, referredProfileRes] = await Promise.all([
    client.query("SELECT email, phone FROM profiles WHERE id = ? LIMIT 1", [referrerUserId]),
    client.query("SELECT phone, email FROM profiles WHERE id = ? LIMIT 1", [params.referredUserId]),
  ]);
  const refEmail = String(refProfileRes.rows[0]?.email || "").trim().toLowerCase();
  const refPhone = normalizePhoneForFraudCheck(refProfileRes.rows[0]?.phone);
  const cleanReferredEmail = String(params.referredEmail || referredProfileRes.rows[0]?.email || "").trim().toLowerCase();
  const cleanReferredPhone = normalizePhoneForFraudCheck(params.referredPhone || referredProfileRes.rows[0]?.phone);

  if (
    referrerUserId === params.referredUserId ||
    (refEmail && cleanReferredEmail && refEmail === cleanReferredEmail) ||
    (refPhone && cleanReferredPhone && refPhone === cleanReferredPhone)
  ) {
    await writeEarnLearnAuditTx(client, {
      actorId: params.referredUserId,
      action: "BLOCK_SELF_REFERRAL",
      entityType: "referral_code",
      entityId: codeRow.code,
      details: {
        code: codeRow.code,
        referrerUserId,
        sameUser: referrerUserId === params.referredUserId,
        sameEmail: Boolean(refEmail && cleanReferredEmail && refEmail === cleanReferredEmail),
        samePhone: Boolean(refPhone && cleanReferredPhone && refPhone === cleanReferredPhone),
      },
    });
    return { attached: false, reason: "Self-referral is not allowed." };
  }

  // Flag suspicious duplicate phone / email pattern (never auto-ban; send to admin queue)
  let isSuspicious = 0;
  let suspiciousReason: string | null = null;
  if (cleanReferredPhone) {
    const dupPhoneRes = await client.query(
      "SELECT COUNT(*) AS cnt FROM referrals WHERE normalized_phone = ? AND status != 'rejected'",
      [cleanReferredPhone]
    );
    if (Number(dupPhoneRes.rows[0]?.cnt || 0) > 0) {
      isSuspicious = 1;
      suspiciousReason = "Normalized phone matches an earlier referral conversion; queued for admin audit.";
    }
  }

  // Ensure referrer wallet exists
  await ensureStudentEarnLearnAccountTx(client, referrerUserId);

  const pendingReward = settings.referral_points_reward + settings.bonus_referral_points;
  const referralId = crypto.randomUUID();
  const hasApp = Boolean(params.applicationId);
  const initialStatus = isSuspicious ? "flagged" : hasApp ? "internship_applied" : "registered";
  const initialStep = hasApp ? 3 : 2;
  const resolvedPlatform = (campRow?.platform || clickRow?.source_platform || params.sourcePlatform || "direct").toLowerCase().slice(0, 30);
  const expiresSql = new Date(Date.now() + settings.attribution_window_days * 86400 * 1000)
    .toISOString()
    .slice(0, 19)
    .replace("T", " ");

  await client.query(
    `INSERT INTO referrals (
      id, referrer_user_id, referred_user_id, referral_code, code_type,
      source_platform, campaign_slug, attribution_token, landing_url, attributed_at, expires_at,
      referred_email, referred_name, normalized_phone,
      application_id, applied_program, status, progress_step, pending_points,
      is_suspicious, suspicious_reason
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      referralId,
      referrerUserId,
      params.referredUserId,
      codeRow.code,
      codeRow.code_type,
      resolvedPlatform,
      campRow?.tracking_slug || null,
      clickRow?.attribution_token || attrToken || null,
      params.landingUrl || clickRow?.landing_url || null,
      expiresSql,
      cleanReferredEmail || null,
      params.referredName || null,
      cleanReferredPhone || null,
      params.applicationId || null,
      params.appliedProgram || null,
      initialStatus,
      initialStep,
      pendingReward,
      isSuspicious,
      suspiciousReason,
    ]
  );

  if (clickRow?.id && !clickRow.consumed_by_user_id) {
    await client.query(
      "UPDATE referral_clicks SET consumed_by_user_id = ?, consumed_at = NOW() WHERE id = ?",
      [params.referredUserId, clickRow.id]
    );
  }

  await client.query(
    `INSERT INTO referral_events (id, referral_id, event_step, event_name, actor_id, notes)
     VALUES (?, ?, 1, 'link_clicked', ?, 'Referral link visited'),
            (?, ?, 2, 'registered', ?, 'Referred student registered')`,
    [crypto.randomUUID(), referralId, params.referredUserId, crypto.randomUUID(), referralId, params.referredUserId]
  );

  if (hasApp) {
    await client.query(
      `INSERT INTO referral_events (id, referral_id, event_step, event_name, actor_id, notes)
       VALUES (?, ?, 3, 'internship_applied', ?, ?)`,
      [crypto.randomUUID(), referralId, params.referredUserId, `Applied for ${params.appliedProgram || "Program"}`]
    );
  }

  await client.query("UPDATE referral_codes SET registrations_count = registrations_count + 1 WHERE id = ?", [codeRow.id]);

  if (campRow) {
    await client.query(
      `UPDATE social_campaigns
       SET registrations_count = registrations_count + 1,
           pending_joins = pending_joins + 1
       WHERE id = ?`,
      [campRow.id]
    );
  }

  await client.query(
    `UPDATE points_wallets SET pending_points = pending_points + ? WHERE user_id = ?`,
    [pendingReward, referrerUserId]
  );

  await emitNotificationTx(client, {
    userId: referrerUserId,
    dedupeKey: `ref_reg:${referralId}`,
    title: "New Referral Registered!",
    message: `${sanitizeMaskedName(params.referredName, cleanReferredEmail)} joined via your code ${codeRow.code}. ${pendingReward} pts added to Pending Points.`,
    link: "/dashboard?tab=earn-learn",
  });

  return { attached: true, referralId, codeType: codeRow.code_type };
}

export async function advanceAndMaybeQualifyReferralTx(
  client: DbTransactionClient,
  params: {
    referredUserId?: string | null;
    applicationId?: string | null;
    newStatus: ReferralStatus;
    notes?: string;
    actorId?: string | null;
  }
) {
  let refRes;
  if (params.applicationId) {
    refRes = await client.query("SELECT * FROM referrals WHERE application_id = ? LIMIT 1", [params.applicationId]);
  }
  if ((!refRes || refRes.rows.length === 0) && params.referredUserId) {
    refRes = await client.query("SELECT * FROM referrals WHERE referred_user_id = ? LIMIT 1", [params.referredUserId]);
  }
  if (!refRes || refRes.rows.length === 0) return;

  const ref = refRes.rows[0];
  if (ref.status === "points_credited" || ref.status === "rejected") return;

  const normalizedStatus =
    params.newStatus === "internship_started"
      ? "started"
      : params.newStatus === "internship_completed"
      ? "completed"
      : params.newStatus;
  const targetStep = REFERRAL_STEP_MAP[normalizedStatus] || Number(ref.progress_step || 2);
  if (targetStep > Number(ref.progress_step || 1)) {
    await client.query(
      `UPDATE referrals
       SET status = CASE WHEN is_suspicious = 1 THEN 'flagged' ELSE ? END,
           progress_step = ?, application_id = COALESCE(application_id, ?), updated_at = NOW()
       WHERE id = ?`,
      [normalizedStatus, targetStep, params.applicationId || null, ref.id]
    );

    await client.query(
      `INSERT INTO referral_events (id, referral_id, event_step, event_name, actor_id, notes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [crypto.randomUUID(), ref.id, targetStep, normalizedStatus, params.actorId || null, params.notes || null]
    );

    if (["approved", "started", "completed"].includes(normalizedStatus)) {
      await emitNotificationTx(client, {
        userId: ref.referrer_user_id,
        dedupeKey: `ref_stage:${ref.id}:${normalizedStatus}`,
        title: `Referral Progress: ${normalizedStatus.charAt(0).toUpperCase() + normalizedStatus.slice(1)}`,
        message: `Your referred student (${sanitizeMaskedName(ref.referred_name, ref.referred_email)}) reached the "${normalizedStatus}" stage.`,
        link: "/dashboard?tab=earn-learn",
      });
    }
  }

  const settings = await getSettingsTx((s, p) => client.query(s, p));
  const qualifyStep = REFERRAL_STEP_MAP[settings.qualifying_action] || 7;
  if (targetStep >= qualifyStep && Number(ref.is_suspicious) !== 1) {
    await creditVerifiedReferralTx(client, ref.id, params.actorId || "system_qualifying_check");
  }
}

export async function creditVerifiedReferralTx(
  client: DbTransactionClient,
  referralId: string,
  adminOrActorId: string
): Promise<{ success: boolean; pointsAwarded: number; error?: string }> {
  const refRes = await client.query("SELECT * FROM referrals WHERE id = ? LIMIT 1", [referralId]);
  if (refRes.rows.length === 0) return { success: false, pointsAwarded: 0, error: "Referral not found" };
  const ref = refRes.rows[0];

  if (ref.status === "points_credited") {
    return { success: true, pointsAwarded: 0 };
  }
  if (ref.status === "rejected" || Number(ref.is_suspicious) === 1) {
    return { success: false, pointsAwarded: 0, error: "Referral is flagged or rejected" };
  }

  const settings = await getSettingsTx((s, p) => client.query(s, p));
  const rewardPoints = settings.referral_points_reward + settings.bonus_referral_points;

  const res = await creditPointsIdempotentTx(client, {
    userId: ref.referrer_user_id,
    points: rewardPoints,
    sourceType: "referral",
    referenceKey: `ref_credit:${ref.id}`,
    description: `Verified referral reward for ${ref.referral_code}`,
    txType: "credit",
    createdBy: adminOrActorId,
    reducePendingBy: Number(ref.pending_points || rewardPoints),
  });

  if (res.credited) {
    await client.query(
      `UPDATE referrals
       SET status = 'points_credited', progress_step = 8, points_awarded = ?, pending_points = 0,
           verified_by = ?, verified_at = NOW(), credited_at = NOW(), updated_at = NOW()
       WHERE id = ?`,
      [rewardPoints, adminOrActorId, ref.id]
    );
    await client.query(
      `INSERT INTO referral_events (id, referral_id, event_step, event_name, actor_id, notes)
       VALUES (?, ?, 8, 'points_credited', ?, ?)`,
      [crypto.randomUUID(), ref.id, adminOrActorId, `Credited ${rewardPoints} points`]
    );
    await client.query(
      `UPDATE referral_codes SET successful_referrals = successful_referrals + 1 WHERE UPPER(code) = UPPER(?)`,
      [ref.referral_code]
    );

    await emitNotificationTx(client, {
      userId: ref.referrer_user_id,
      dedupeKey: `ref_pts:${ref.id}`,
      title: `+${rewardPoints} Earn & Learn Points Credited!`,
      message: `Your referral (${sanitizeMaskedName(ref.referred_name, ref.referred_email)}, code ${ref.referral_code}) qualified and ${rewardPoints} points are now available.`,
      link: "/dashboard?tab=earn-learn",
    });

    // System 2: If referral came from LinkedIn / Instagram tracking campaign, credit verified join & check 50/100 milestones
    if (ref.campaign_slug) {
      const campRes = await client.query(
        "SELECT * FROM social_campaigns WHERE tracking_slug = ? LIMIT 1",
        [ref.campaign_slug]
      );
      if (campRes.rows.length > 0) {
        const camp = campRes.rows[0];
        await client.query(
          `UPDATE social_campaigns
           SET verified_joins = verified_joins + 1,
               pending_joins = GREATEST(0, pending_joins - 1),
               updated_at = NOW()
           WHERE id = ?`,
          [camp.id]
        );
        const updatedCamp = await client.query("SELECT * FROM social_campaigns WHERE id = ? LIMIT 1", [camp.id]);
        const vJoins = Number(updatedCamp.rows[0]?.verified_joins || 0);

        if (vJoins >= 50 && !updatedCamp.rows[0]?.milestone_50_claimed && settings.acquisition_milestone_50_points > 0) {
          const m50 = await creditPointsIdempotentTx(client, {
            userId: camp.user_id,
            points: settings.acquisition_milestone_50_points,
            sourceType: `${camp.platform}_acquisition_50`,
            referenceKey: `camp_ms50:${camp.id}`,
            description: `${camp.platform.toUpperCase()} Campaign 50-Join Milestone Bonus`,
            txType: "milestone",
            createdBy: adminOrActorId,
          });
          if (m50.credited) {
            await client.query(
              `INSERT IGNORE INTO social_milestones (id, user_id, campaign_id, platform, milestone_joins, points_awarded, reference_key)
               VALUES (?, ?, ?, ?, 50, ?, ?)`,
              [crypto.randomUUID(), camp.user_id, camp.id, camp.platform, settings.acquisition_milestone_50_points, `camp_ms50:${camp.id}`]
            );
            await client.query(
              "UPDATE social_campaigns SET milestone_50_claimed = 1, points_earned = points_earned + ? WHERE id = ?",
              [settings.acquisition_milestone_50_points, camp.id]
            );
            await emitNotificationTx(client, {
              userId: camp.user_id,
              dedupeKey: `ms50:${camp.id}`,
              title: `50 Verified Joins Milestone Reached!`,
              message: `Your ${camp.platform.toUpperCase()} campaign reached 50 verified joins! +${settings.acquisition_milestone_50_points} bonus points credited.`,
              link: "/dashboard?tab=earn-learn",
            });
          }
        }

        if (vJoins >= 100 && !updatedCamp.rows[0]?.milestone_100_claimed && settings.acquisition_milestone_100_points > 0) {
          const m100 = await creditPointsIdempotentTx(client, {
            userId: camp.user_id,
            points: settings.acquisition_milestone_100_points,
            sourceType: `${camp.platform}_acquisition_100`,
            referenceKey: `camp_ms100:${camp.id}`,
            description: `${camp.platform.toUpperCase()} Campaign 100-Join Milestone Bonus`,
            txType: "milestone",
            createdBy: adminOrActorId,
          });
          if (m100.credited) {
            await client.query(
              `INSERT IGNORE INTO social_milestones (id, user_id, campaign_id, platform, milestone_joins, points_awarded, reference_key)
               VALUES (?, ?, ?, ?, 100, ?, ?)`,
              [crypto.randomUUID(), camp.user_id, camp.id, camp.platform, settings.acquisition_milestone_100_points, `camp_ms100:${camp.id}`]
            );
            await client.query(
              "UPDATE social_campaigns SET milestone_100_claimed = 1, points_earned = points_earned + ? WHERE id = ?",
              [settings.acquisition_milestone_100_points, camp.id]
            );
            await emitNotificationTx(client, {
              userId: camp.user_id,
              dedupeKey: `ms100:${camp.id}`,
              title: `100 Verified Joins Milestone Reached!`,
              message: `Your ${camp.platform.toUpperCase()} campaign reached 100 verified joins! +${settings.acquisition_milestone_100_points} bonus points credited.`,
              link: "/dashboard?tab=earn-learn",
            });
          }
        }
      }
    }
  }

  return { success: true, pointsAwarded: rewardPoints };
}

export async function evaluateCheckoutDiscountServer(input: {
  code?: string | null;
  loyaltyTierId?: string | null;
  userId?: string | null;
  target: "internship" | "course" | "certificate" | "premium_plan" | "application";
  originalAmount: number;
  domainOrCourseSlug?: string | null;
}): Promise<{
  valid: boolean;
  source: "reward_voucher" | "referral_standard" | "referral_high_point_50" | "loyalty_tier" | "none";
  codeUsed?: string;
  codeType?: string;
  discountPct: number;
  discountAmount: number;
  finalAmount: number;
  label?: string;
  error?: string;
}> {
  const originalAmount = Math.max(0, Number(input.originalAmount) || 0);
  if (originalAmount === 0) {
    return { valid: false, source: "none", discountPct: 0, discountAmount: 0, finalAmount: 0 };
  }

  const settings = await getSettingsTx((sql, params) => dbQuery(sql, params));
  const currentPlatform = input.target === "course" ? "course" : "internship";

  // Option A0: Centralized Reward Voucher (SKXREW-XXXXXXXX / legacy SKY-RWD / SKY-CLM)
  if (input.code && input.code.trim()) {
    const cleanCode = input.code.trim().toUpperCase();
    const vRes = await dbQuery(
      "SELECT * FROM reward_vouchers WHERE UPPER(voucher_code) = ? LIMIT 1",
      [cleanCode]
    );
    if (vRes.rows.length > 0) {
      const v = vRes.rows[0];
      if (v.status === "revoked") {
        return { valid: false, source: "none", discountPct: 0, discountAmount: 0, finalAmount: originalAmount, error: "This reward voucher has been revoked." };
      }
      if (v.status === "used" || Number(v.uses_count || 0) >= Number(v.max_uses || 1)) {
        return { valid: false, source: "none", discountPct: 0, discountAmount: 0, finalAmount: originalAmount, error: "This reward voucher has already been redeemed." };
      }
      if (v.expires_at && new Date(v.expires_at).getTime() < Date.now()) {
        await dbQuery("UPDATE reward_vouchers SET status = 'expired' WHERE id = ? AND status = 'active'", [v.id]);
        return { valid: false, source: "none", discountPct: 0, discountAmount: 0, finalAmount: originalAmount, error: "This reward voucher has expired." };
      }
      if (v.status !== "active" && v.status !== "reserved") {
        return { valid: false, source: "none", discountPct: 0, discountAmount: 0, finalAmount: originalAmount, error: "Reward voucher is not active." };
      }
      if (input.userId && v.user_id && String(v.user_id) !== String(input.userId)) {
        return { valid: false, source: "none", discountPct: 0, discountAmount: 0, finalAmount: originalAmount, error: "This personal reward voucher belongs to another student account." };
      }
      if (originalAmount < Number(v.min_purchase_amount || 0)) {
        return { valid: false, source: "none", discountPct: 0, discountAmount: 0, finalAmount: originalAmount, error: `Minimum purchase of ₹${v.min_purchase_amount} required for this voucher.` };
      }

      const eligPlat = String(v.eligible_platform || "both").toLowerCase();
      if (eligPlat !== "both" && eligPlat !== "all" && eligPlat !== currentPlatform) {
        return { valid: false, source: "none", discountPct: 0, discountAmount: 0, finalAmount: originalAmount, error: `This voucher is valid on Skyrovix ${eligPlat} only.` };
      }
      const eligTarget = String(v.eligible_target || "all").toLowerCase();
      if (eligTarget !== "all" && eligTarget !== "both" && eligTarget !== input.target) {
        return { valid: false, source: "none", discountPct: 0, discountAmount: 0, finalAmount: originalAmount, error: `This voucher is only valid for ${eligTarget} checkout.` };
      }

      const dType = String(v.discount_type || "percentage").toLowerCase();
      const dVal = Number(v.discount_value || 0);
      let discountAmount = 0;
      let discountPct = 0;
      if (dType === "free" || (dType === "percentage" && dVal >= 100)) {
        discountAmount = originalAmount;
        discountPct = 100;
      } else if (dType === "fixed") {
        discountAmount = Math.min(originalAmount, Math.round(dVal));
        discountPct = Math.round((discountAmount / Math.max(1, originalAmount)) * 100);
      } else {
        discountPct = Math.min(100, Math.max(0, dVal));
        discountAmount = Math.min(originalAmount, Math.round((originalAmount * discountPct) / 100));
      }

      return {
        valid: true,
        source: "reward_voucher",
        codeUsed: v.voucher_code,
        codeType: "reward_voucher",
        discountPct,
        discountAmount,
        finalAmount: Math.max(0, originalAmount - discountAmount),
        label: `${v.title} (${v.voucher_code})`,
      };
    }
  }

  // Option A: Referral Code (Standard 5-10% OR System 1 High-Point 50%)
  if (input.code && input.code.trim()) {
    const cleanCode = input.code.trim().toUpperCase();
    const rcRes = await dbQuery(
      "SELECT * FROM referral_codes WHERE UPPER(code) = ? AND is_active = 1 LIMIT 1",
      [cleanCode]
    );
    if (rcRes.rows.length > 0) {
      const rc = rcRes.rows[0];
      if (rc.expires_at && new Date(rc.expires_at).getTime() < Date.now()) {
        return { valid: false, source: "none", discountPct: 0, discountAmount: 0, finalAmount: originalAmount, error: "This referral code has expired." };
      }
      if (rc.max_uses > 0 && rc.uses_count >= rc.max_uses) {
        return { valid: false, source: "none", discountPct: 0, discountAmount: 0, finalAmount: originalAmount, error: "This referral code has reached its maximum usage limit." };
      }

      if (input.userId) {
        if (String(rc.user_id) === String(input.userId)) {
          return { valid: false, source: "none", discountPct: 0, discountAmount: 0, finalAmount: originalAmount, error: "You cannot apply your own referral code." };
        }
        // New student check for High-Point 50% or New Student Referral Discount
        const priorApps = await dbQuery(
          "SELECT COUNT(*) AS cnt FROM applications WHERE user_id = ? AND (status = 'completed' OR plan_payment_status = 'paid' OR certificate_payment_status = 'approved')",
          [input.userId]
        );
        const priorCourses = await dbQuery(
          "SELECT COUNT(*) AS cnt FROM enrollments WHERE user_id = ? AND amount_paid > 0",
          [input.userId]
        );
        const isExistingPaidStudent = Number(priorApps.rows[0]?.cnt || 0) > 0 || Number(priorCourses.rows[0]?.cnt || 0) > 0;
        if (rc.code_type === "high_point_50" && isExistingPaidStudent) {
          return {
            valid: false,
            source: "none",
            discountPct: 0,
            discountAmount: 0,
            finalAmount: originalAmount,
            error: "The 50% High-Point Referral Discount is exclusively for new students.",
          };
        }
      }

      if (rc.code_type === "high_point_50") {
        const wRes = await dbQuery(
          "SELECT total_earned, high_point_50_eligible FROM points_wallets WHERE user_id = ? LIMIT 1",
          [rc.user_id]
        );
        const w = wRes.rows[0];
        if (!w || !w.high_point_50_eligible || Number(w.total_earned) < settings.high_point_threshold) {
          return {
            valid: false,
            source: "none",
            discountPct: 0,
            discountAmount: 0,
            finalAmount: originalAmount,
            error: "Referrer is not eligible for the 50% High-Point campaign.",
          };
        }

        const pct = settings.high_point_discount_pct;
        const discountAmount = Math.round((originalAmount * pct) / 100);
        return {
          valid: true,
          source: "referral_high_point_50",
          codeUsed: rc.code,
          codeType: rc.code_type,
          discountPct: pct,
          discountAmount,
          finalAmount: Math.max(0, originalAmount - discountAmount),
          label: `High-Point 50% Referral Discount (${rc.code})`,
        };
      }

      const pct = settings.new_student_discount_pct;
      const discountAmount = Math.round((originalAmount * pct) / 100);
      return {
        valid: true,
        source: "referral_standard",
        codeUsed: rc.code,
        codeType: rc.code_type,
        discountPct: pct,
        discountAmount,
        finalAmount: Math.max(0, originalAmount - discountAmount),
        label: `New Student Referral Discount (${pct}% OFF)`,
      };
    }
  }

  // Option B: Existing Student Points-Based Loyalty Discount Tier
  if (input.loyaltyTierId && input.userId) {
    const tierRes = await dbQuery(
      "SELECT * FROM discount_campaigns WHERE id = ? AND is_active = 1 LIMIT 1",
      [input.loyaltyTierId]
    );
    if (tierRes.rows.length > 0) {
      const t = tierRes.rows[0];
      if (t.expires_at && new Date(t.expires_at).getTime() < Date.now()) {
        return { valid: false, source: "none", discountPct: 0, discountAmount: 0, finalAmount: originalAmount, error: "This discount campaign has expired." };
      }
      const [wRes, rRes] = await Promise.all([
        dbQuery("SELECT total_earned FROM points_wallets WHERE user_id = ? LIMIT 1", [input.userId]),
        dbQuery("SELECT COUNT(*) AS cnt FROM referrals WHERE referrer_user_id = ? AND status = 'points_credited'", [input.userId]),
      ]);
      const earned = Number(wRes.rows[0]?.total_earned || 0);
      const refs = Number(rRes.rows[0]?.cnt || 0);
      if (earned < Number(t.required_points) || refs < Number(t.required_referrals)) {
        return {
          valid: false,
          source: "none",
          discountPct: 0,
          discountAmount: 0,
          finalAmount: originalAmount,
          error: `Requires ${t.required_points} points and ${t.required_referrals} successful referrals to unlock ${t.discount_pct}% OFF.`,
        };
      }
      const pct = Number(t.discount_pct);
      const discountAmount = Math.round((originalAmount * pct) / 100);
      return {
        valid: true,
        source: "loyalty_tier",
        codeUsed: `TIER_${t.tier_level.toUpperCase().replace(/\s+/g, "_")}`,
        discountPct: pct,
        discountAmount,
        finalAmount: Math.max(0, originalAmount - discountAmount),
        label: `${t.tier_level} Loyalty Discount (${pct}% OFF)`,
      };
    }
  }

  return { valid: false, source: "none", discountPct: 0, discountAmount: 0, finalAmount: originalAmount };
}

/**
 * Atomically locks & marks a reward_vouchers row as `used` during payment settlement
 * so a voucher cannot be double-spent across skyrovix.in & skyrovix.online.
 */
export async function consumeCheckoutVoucherTx(
  client: DbTransactionClient,
  params: {
    code?: string | null;
    userId?: string | null;
    orderId?: string | null;
    platform?: "internship" | "course";
  }
): Promise<{ consumed: boolean; reason?: string }> {
  const cleanCode = String(params.code || "").trim().toUpperCase();
  if (!cleanCode) return { consumed: false };

  const vRes = await client.query(
    "SELECT * FROM reward_vouchers WHERE UPPER(voucher_code) = ? LIMIT 1 FOR UPDATE",
    [cleanCode]
  );
  if (vRes.rows.length === 0) return { consumed: false };
  const v = vRes.rows[0];

  if (v.status === "revoked" || v.status === "expired") {
    return { consumed: false, reason: `Voucher is ${v.status}` };
  }
  if (v.status === "used" || Number(v.uses_count || 0) >= Number(v.max_uses || 1)) {
    return { consumed: false, reason: "Voucher already used" };
  }
  if (v.expires_at && new Date(v.expires_at).getTime() < Date.now()) {
    await client.query("UPDATE reward_vouchers SET status = 'expired' WHERE id = ?", [v.id]);
    return { consumed: false, reason: "Voucher expired" };
  }

  const nextUses = Number(v.uses_count || 0) + 1;
  const nextStatus = nextUses >= Number(v.max_uses || 1) ? "used" : "active";
  await client.query(
    `UPDATE reward_vouchers
     SET uses_count = ?, status = ?, used_at = NOW(),
         used_order_id = COALESCE(?, used_order_id),
         used_platform = COALESCE(?, used_platform),
         updated_at = NOW()
     WHERE id = ?`,
    [nextUses, nextStatus, params.orderId || null, params.platform || "internship", v.id]
  );

  if (v.user_id) {
    await emitNotificationTx(client, {
      userId: v.user_id,
      dedupeKey: `voucher_used:${v.voucher_code}:${params.orderId || nextUses}`,
      title: `Voucher Used: ${v.voucher_code}`,
      message: `Your reward voucher ${v.voucher_code} (${v.title}) was applied on Skyrovix ${params.platform || "internship"}.`,
      link: "/dashboard?tab=earn-learn",
    });
  }

  return { consumed: true };
}

export async function submitSocialPromotionServer(input: {
  userId: string;
  platform: "linkedin" | "instagram";
  postUrl?: string | null;
  screenshotUrl?: string | null;
  captionNotes?: string | null;
}) {
  const verifiedUserId = await assertStudentAccess(input.userId);
  const { platform } = input;
  const rawUrl = (input.postUrl || "").trim();
  const shotUrl = (input.screenshotUrl || "").trim();

  if (platform === "linkedin" && !rawUrl) {
    throw new Error("Please provide your LinkedIn post URL mentioning @Skyrovix.");
  }
  if (!rawUrl && !shotUrl) {
    throw new Error("Please submit your post URL or upload a screenshot.");
  }

  if (shotUrl && !shotUrl.startsWith("/uploads/") && !/^https:\/\/.+/i.test(shotUrl)) {
    throw new Error("Invalid screenshot URL.");
  }

  let normalizedUrl: string | null = null;
  let finalPostUrl: string | null = null;
  if (rawUrl) {
    finalPostUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    let parsed: URL;
    try {
      parsed = new URL(finalPostUrl);
      normalizedUrl = normalizeUrlForDuplicateCheck(finalPostUrl);
    } catch {
      throw new Error("Please enter a valid post URL.");
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("Only HTTP/HTTPS social post links are permitted.");
    }
    const host = parsed.hostname.toLowerCase();
    if (platform === "linkedin" && !host.includes("linkedin.com") && !host.includes("lnkd.in")) {
      throw new Error("Please enter a valid LinkedIn post URL (linkedin.com).");
    }
    if (platform === "instagram" && !host.includes("instagram.com") && !host.includes("instagr.am")) {
      throw new Error("Please enter a valid Instagram post/reel URL (instagram.com).");
    }
  }

  return withTransaction(async (client) => {
    await ensureStudentEarnLearnAccountTx(client, verifiedUserId);

    // Rate limit: max 5 social submissions per 24 hours
    const rateRes = await client.query(
      `SELECT COUNT(*) AS cnt FROM social_promotions
       WHERE user_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)`,
      [verifiedUserId]
    );
    if (Number(rateRes.rows[0]?.cnt || 0) >= 5) {
      throw new Error("Submission rate limit reached (max 5 submissions per 24 hours).");
    }

    // Duplicate post detection across all users
    if (normalizedUrl) {
      const dupRes = await client.query(
        `SELECT id FROM social_promotions WHERE normalized_url = ? AND status != 'rejected' LIMIT 1`,
        [normalizedUrl]
      );
      if (dupRes.rows.length > 0) {
        throw new Error("Duplicate post URL detected. This social post has already been submitted.");
      }
    }

    // Prevent approving more than 1 rewarded post per platform if user already has pending or approved
    const alreadyRes = await client.query(
      `SELECT status FROM social_promotions WHERE user_id = ? AND platform = ? AND status IN ('pending', 'approved') LIMIT 1`,
      [verifiedUserId, platform]
    );
    if (alreadyRes.rows.length > 0) {
      const st = alreadyRes.rows[0].status;
      throw new Error(
        st === "approved"
          ? `You have already earned the ${platform.toUpperCase()} promotion reward!`
          : `You already have a ${platform.toUpperCase()} promotion submission pending admin verification.`
      );
    }

    const campRes = await client.query(
      "SELECT tracking_url FROM social_campaigns WHERE user_id = ? AND platform = ? LIMIT 1",
      [verifiedUserId, platform]
    );

    const id = crypto.randomUUID();
    await client.query(
      `INSERT INTO social_promotions (
        id, user_id, platform, post_url, normalized_url, screenshot_url, tracking_link, caption_notes, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        id,
        verifiedUserId,
        platform,
        finalPostUrl,
        normalizedUrl,
        shotUrl || null,
        campRes.rows[0]?.tracking_url || null,
        input.captionNotes?.trim().slice(0, 500) || null,
      ]
    );

    await writeEarnLearnAuditTx(client, {
      actorId: verifiedUserId,
      action: "SUBMIT_SOCIAL_PROMO",
      entityType: "social_promotion",
      entityId: id,
      details: { platform, postUrl: finalPostUrl },
    });

    return { success: true, id };
  });
}

export async function redeemRewardServer(input: {
  userId: string;
  rewardId: string;
  studentNote?: string;
}) {
  const verifiedUserId = await assertStudentAccess(input.userId);
  return withTransaction(async (client) => {
    const settings = await ensureStudentEarnLearnAccountTx(client, verifiedUserId);

    // Lock reward row to verify live stock count atomically
    const rewardRes = await client.query(
      "SELECT * FROM rewards WHERE id = ? AND is_active = 1 LIMIT 1 FOR UPDATE",
      [input.rewardId]
    );
    if (rewardRes.rows.length === 0) {
      throw new Error("Reward item not found or inactive.");
    }
    const reward = rewardRes.rows[0];
    const cost = Number(reward.points_required);

    if (reward.stock_count >= 0 && Number(reward.claimed_count) >= Number(reward.stock_count)) {
      throw new Error("This reward is currently out of stock.");
    }

    // Prevent duplicate active voucher / pending claim for this same reward
    const dupVoucher = await client.query(
      `SELECT id FROM reward_vouchers WHERE user_id = ? AND reward_id = ? AND status IN ('active', 'reserved') LIMIT 1`,
      [verifiedUserId, reward.id]
    );
    if (dupVoucher.rows.length > 0) {
      throw new Error("You already have an active unused voucher for this reward.");
    }

    // Lock wallet row and atomically debit points
    const walletRes = await client.query(
      "SELECT * FROM points_wallets WHERE user_id = ? FOR UPDATE",
      [verifiedUserId]
    );
    const wallet = walletRes.rows[0];
    const minClaimPts = Math.max(1, Number(settings.min_claim_points || 1000));
    const availablePts = Number(wallet?.available_points || 0);
    if (!wallet || availablePts < minClaimPts) {
      throw new Error(`Minimum ${minClaimPts} available referral points required to claim rewards (you have ${availablePts}).`);
    }
    if (availablePts < cost) {
      throw new Error(`Insufficient points. Need ${cost} points, you have ${availablePts}.`);
    }

    const debitRes = await client.query(
      `UPDATE points_wallets
       SET available_points = available_points - ?,
           redeemed_points = redeemed_points + ?,
           updated_at = NOW()
       WHERE user_id = ? AND available_points >= ?`,
      [cost, cost, verifiedUserId, cost]
    );
    if ((debitRes as any).rowCount === 0) {
      throw new Error("Point balance changed; could not deduct points.");
    }

    const claimId = crypto.randomUUID();
    const couponCode = `SKXREW-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    const validityDays = Math.max(1, Number(reward.validity_days || settings.voucher_expiry_days || 90));
    const expiresSql = new Date(Date.now() + validityDays * 86400 * 1000)
      .toISOString()
      .slice(0, 19)
      .replace("T", " ");

    await client.query(
      `INSERT INTO points_transactions (id, user_id, tx_type, source_type, reference_key, points, description, status, source_platform)
       VALUES (?, ?, 'debit', 'reward_redemption', ?, ?, ?, 'completed', 'internship')`,
      [crypto.randomUUID(), verifiedUserId, `redeem:${claimId}`, cost, `Redeemed: ${reward.title}`]
    );

    const eligiblePlatform = String(reward.eligible_platform || "both").toLowerCase();
    const eligibleTarget = String(reward.eligible_target || "all").toLowerCase();
    const dType =
      String(reward.discount_type || "").toLowerCase() === "fixed"
        ? "fixed"
        : Number(reward.discount_pct) >= 100
        ? "free"
        : "percentage";
    const dValue = dType === "fixed" ? Number(reward.discount_amount || 0) : Number(reward.discount_pct || 100);
    const minPurchase = Number(reward.min_purchase_amount || 0);

    // Store in centralized cross-platform reward_vouchers table
    await client.query(
      `INSERT INTO reward_vouchers (
        id, voucher_code, user_id, reward_id, claim_id, title,
        discount_type, discount_value, min_purchase_amount,
        eligible_platform, eligible_target, max_uses, uses_count, status, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, 'active', ?)`,
      [
        crypto.randomUUID(),
        couponCode,
        verifiedUserId,
        reward.id,
        claimId,
        reward.title,
        dType,
        dValue,
        minPurchase,
        eligiblePlatform,
        eligibleTarget,
        expiresSql,
      ]
    );

    // Mirror into coupons table for backward compatibility with legacy coupon validators
    const legacyAppliesTo =
      eligiblePlatform === "course"
        ? "course"
        : eligibleTarget !== "all"
        ? eligibleTarget
        : "both";
    await client.query(
      `INSERT INTO coupons (id, code, description, discount_type, discount_value, min_amount, applies_to, max_uses, single_use_per_user, expires_at, is_active, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1, ?, 1, ?)`,
      [
        crypto.randomUUID(),
        couponCode,
        `Earn & Learn Voucher: ${reward.title}`,
        dType,
        dValue,
        minPurchase,
        legacyAppliesTo,
        expiresSql,
        verifiedUserId,
      ]
    );

    await client.query(
      `INSERT INTO reward_claims (
        id, user_id, reward_id, reward_title, claim_type, points_spent, generated_coupon_code, status, student_note, source_platform
      ) VALUES (?, ?, ?, ?, 'store_redemption', ?, ?, 'completed', ?, 'internship')`,
      [claimId, verifiedUserId, reward.id, reward.title, cost, couponCode, input.studentNote?.slice(0, 400) || null]
    );

    await client.query("UPDATE rewards SET claimed_count = claimed_count + 1 WHERE id = ?", [reward.id]);

    await emitNotificationTx(client, {
      userId: verifiedUserId,
      dedupeKey: `voucher_gen:${couponCode}`,
      title: `Voucher Generated: ${couponCode}`,
      message: `You redeemed ${cost} pts for "${reward.title}". Use code ${couponCode} across Skyrovix Internship & Course before expiry.`,
      link: "/dashboard?tab=earn-learn",
    });

    await writeEarnLearnAuditTx(client, {
      actorId: verifiedUserId,
      action: "REDEEM_VOUCHER",
      entityType: "reward_voucher",
      entityId: couponCode,
      details: { rewardId: reward.id, cost, discountType: dType, discountValue: dValue, expiresSql },
    });

    return { success: true, claimId, couponCode, pointsSpent: cost, rewardTitle: reward.title, expiresAt: expiresSql };
  });
}

export async function submitPointsClaimRequestServer(input: {
  userId: string;
  pointsToClaim: number;
  rewardTitle: string;
  studentNote?: string;
}) {
  const verifiedUserId = await assertStudentAccess(input.userId);
  return withTransaction(async (client) => {
    const settings = await ensureStudentEarnLearnAccountTx(client, verifiedUserId);
    const pts = Math.floor(Number(input.pointsToClaim) || 0);
    if (pts < settings.min_claim_points) {
      throw new Error(`Minimum ${settings.min_claim_points} available points required to submit a reward claim.`);
    }

    const walletRes = await client.query("SELECT * FROM points_wallets WHERE user_id = ? FOR UPDATE", [verifiedUserId]);
    const wallet = walletRes.rows[0];
    if (!wallet || Number(wallet.available_points) < pts) {
      throw new Error("Insufficient available points for this claim.");
    }

    const debit = await client.query(
      `UPDATE points_wallets
       SET available_points = available_points - ?, redeemed_points = redeemed_points + ?, updated_at = NOW()
       WHERE user_id = ? AND available_points >= ?`,
      [pts, pts, verifiedUserId, pts]
    );
    if ((debit as any).rowCount === 0) throw new Error("Failed to reserve points.");

    const claimId = crypto.randomUUID();
    await client.query(
      `INSERT INTO points_transactions (id, user_id, tx_type, source_type, reference_key, points, description, status)
       VALUES (?, ?, 'debit', 'reward_claim', ?, ?, ?, 'pending')`,
      [crypto.randomUUID(), verifiedUserId, `claim_req:${claimId}`, pts, `Claim request: ${input.rewardTitle}`]
    );

    await client.query(
      `INSERT INTO reward_claims (
        id, user_id, reward_title, claim_type, points_spent, status, student_note
      ) VALUES (?, ?, ?, 'points_cashout_coupon', ?, 'pending', ?)`,
      [claimId, verifiedUserId, input.rewardTitle.trim().slice(0, 150), pts, input.studentNote?.trim().slice(0, 400) || null]
    );

    return { success: true, claimId };
  });
}

// ══════════════════════════════════════════════
// ADMIN FUNCTIONS (Admin-only, Role Verified)
// ══════════════════════════════════════════════

async function assertAdmin(adminId: string): Promise<string> {
  const authUser = await getAuthenticatedUserFromTanstackRequest();
  if (authUser) {
    const okAuth = await checkIsAdmin(authUser.id);
    if (!okAuth) throw new Error("Unauthorized: Admin access required.");
    return authUser.id;
  }
  const ok = await checkIsAdmin(adminId);
  if (!ok) throw new Error("Unauthorized: Admin access required.");
  return adminId;
}

export async function getAdminEarnLearnOverviewServer(adminId: string) {
  await assertAdmin(adminId);
  const settings = await getSettingsTx((s, p) => dbQuery(s, p));

  // Auto-expire overdue vouchers before summarizing
  await dbQuery(
    `UPDATE reward_vouchers SET status = 'expired', updated_at = NOW()
     WHERE status = 'active' AND expires_at IS NOT NULL AND expires_at < NOW()`
  ).catch(() => {});

  const [
    referralsRes,
    walletsRes,
    txRes,
    promosRes,
    claimsRes,
    vouchersRes,
    rewardsRes,
    tiersRes,
    campaignsRes,
    statsAppsRes,
    clicksRes,
    auditRes,
    badgesRes,
  ] = await Promise.all([
    dbQuery(
      `SELECT r.*,
              rp.full_name AS referrer_name, rp.email AS referrer_email
       FROM referrals r
       LEFT JOIN profiles rp ON rp.id = r.referrer_user_id
       ORDER BY r.created_at DESC`
    ),
    dbQuery(
      `SELECT w.*, p.full_name, p.email, rc.code AS standard_code,
              (SELECT code FROM referral_codes WHERE user_id = w.user_id AND code_type = 'high_point_50' LIMIT 1) AS high_point_code
       FROM points_wallets w
       LEFT JOIN profiles p ON p.id = w.user_id
       LEFT JOIN referral_codes rc ON rc.user_id = w.user_id AND rc.code_type = 'standard'
       ORDER BY w.total_earned DESC`
    ),
    dbQuery(
      `SELECT t.*, p.full_name, p.email FROM points_transactions t
       LEFT JOIN profiles p ON p.id = t.user_id
       ORDER BY t.created_at DESC LIMIT 180`
    ),
    dbQuery(
      `SELECT sp.*, p.full_name, p.email FROM social_promotions sp
       LEFT JOIN profiles p ON p.id = sp.user_id
       ORDER BY sp.created_at DESC`
    ),
    dbQuery(
      `SELECT rc.*, p.full_name, p.email FROM reward_claims rc
       LEFT JOIN profiles p ON p.id = rc.user_id
       ORDER BY rc.created_at DESC`
    ),
    dbQuery(
      `SELECT rv.*, p.full_name, p.email FROM reward_vouchers rv
       LEFT JOIN profiles p ON p.id = rv.user_id
       ORDER BY rv.created_at DESC LIMIT 200`
    ),
    dbQuery("SELECT * FROM rewards ORDER BY created_at DESC"),
    dbQuery("SELECT * FROM discount_campaigns ORDER BY discount_pct ASC"),
    dbQuery(
      `SELECT sc.*, p.full_name, p.email FROM social_campaigns sc
       LEFT JOIN profiles p ON p.id = sc.user_id
       ORDER BY sc.verified_joins DESC, sc.registrations_count DESC`
    ),
    dbQuery(
      `SELECT COALESCE(SUM(discount_amount), 0) AS total_discounts_saved FROM applications WHERE referral_code_used IS NOT NULL`
    ),
    dbQuery(
      `SELECT COALESCE(SUM(clicks_count), 0) AS total_code_clicks, COALESCE(SUM(registrations_count), 0) AS total_code_regs FROM referral_codes`
    ),
    dbQuery(
      `SELECT l.*, p.full_name AS actor_name, p.email AS actor_email
       FROM earn_learn_audit_logs l
       LEFT JOIN profiles p ON p.id = l.actor_id
       ORDER BY l.created_at DESC LIMIT 120`
    ),
    dbQuery("SELECT * FROM achievement_badges ORDER BY display_order ASC"),
  ]);

  const referrals = referralsRes.rows;
  const totalReferrals = referrals.length;
  const successfulReferrals = referrals.filter((r: any) => r.status === "points_credited").length;
  const pendingReferrals = referrals.filter((r: any) => !["points_credited", "rejected"].includes(r.status)).length;
  const flaggedReferrals = referrals.filter((r: any) => r.status === "flagged" || Number(r.is_suspicious) === 1).length;
  const totalPointsIssued = walletsRes.rows.reduce((sum: number, w: any) => sum + Number(w.total_earned || 0), 0);
  const totalPendingPoints = walletsRes.rows.reduce((sum: number, w: any) => sum + Number(w.pending_points || 0), 0);
  const totalPointsRedeemed = walletsRes.rows.reduce((sum: number, w: any) => sum + Number(w.redeemed_points || 0), 0);
  const totalSocialPromotions = promosRes.rows.length;
  const approvedSocialPromotions = promosRes.rows.filter((p: any) => p.status === "approved").length;
  const totalDiscountsProvided = Number(statsAppsRes.rows[0]?.total_discounts_saved || 0);
  const conversionRate = totalReferrals > 0 ? Math.round((successfulReferrals / totalReferrals) * 100) : 0;
  const activeVouchersCount = (vouchersRes.rows || []).filter((v: any) => v.status === "active").length;
  const totalClicks = Number(clicksRes.rows[0]?.total_code_clicks || 0);
  const totalRegistrations = Number(clicksRes.rows[0]?.total_code_regs || 0);

  return {
    settings,
    analytics: {
      totalReferrals,
      successfulReferrals,
      pendingReferrals,
      flaggedReferrals,
      totalClicks,
      totalRegistrations,
      totalPointsIssued,
      totalPendingPoints,
      totalPointsRedeemed,
      activeVouchersCount,
      totalSocialPromotions,
      approvedSocialPromotions,
      totalDiscountsProvided,
      conversionRate,
    },
    referrals,
    wallets: walletsRes.rows,
    transactions: txRes.rows,
    socialPromotions: promosRes.rows,
    rewardClaims: claimsRes.rows,
    vouchers: vouchersRes.rows || [],
    rewards: rewardsRes.rows,
    discountCampaigns: tiersRes.rows,
    socialCampaigns: campaignsRes.rows,
    auditLogs: auditRes.rows || [],
    badgesCatalog: badgesRes.rows || [],
  };
}

export async function adminReviewReferralServer(input: {
  adminId: string;
  referralId: string;
  action: "approve_credit" | "reject" | "flag_suspicious" | "unflag";
  reason?: string;
}) {
  const actorId = await assertAdmin(input.adminId);
  return withTransaction(async (client) => {
    const rRes = await client.query("SELECT * FROM referrals WHERE id = ? LIMIT 1 FOR UPDATE", [input.referralId]);
    if (rRes.rows.length === 0) throw new Error("Referral not found.");
    const ref = rRes.rows[0];

    await writeEarnLearnAuditTx(client, {
      actorId,
      action: `ADMIN_REFERRAL_${input.action.toUpperCase()}`,
      entityType: "referral",
      entityId: ref.id,
      details: { reason: input.reason || null, previousStatus: ref.status },
    });

    if (input.action === "approve_credit") {
      if (ref.status === "points_credited") return { success: true, message: "Already credited." };
      await client.query("UPDATE referrals SET is_suspicious = 0, suspicious_reason = NULL, admin_notes = COALESCE(?, admin_notes) WHERE id = ?", [input.reason || null, ref.id]);
      const creditRes = await creditVerifiedReferralTx(client, ref.id, actorId);
      if (!creditRes.success) throw new Error(creditRes.error || "Could not credit referral.");
      return { success: true, message: `Approved and credited ${creditRes.pointsAwarded} points.` };
    }

    if (input.action === "reject") {
      await client.query(
        "UPDATE referrals SET status = 'rejected', verified_by = ?, verified_at = NOW(), suspicious_reason = ?, admin_notes = ?, pending_points = 0 WHERE id = ?",
        [actorId, input.reason || "Rejected by admin", input.reason || "Rejected by admin", ref.id]
      );
      await client.query(
        "UPDATE points_wallets SET pending_points = GREATEST(0, pending_points - ?) WHERE user_id = ?",
        [Number(ref.pending_points || 0), ref.referrer_user_id]
      );
      await emitNotificationTx(client, {
        userId: ref.referrer_user_id,
        dedupeKey: `ref_rej:${ref.id}`,
        title: "Referral Not Qualified",
        message: `Referral ${ref.referral_code} was declined during review: ${input.reason || "Did not meet verification criteria"}.`,
        link: "/dashboard?tab=earn-learn",
      });
      return { success: true, message: "Referral rejected." };
    }

    if (input.action === "flag_suspicious") {
      await client.query(
        "UPDATE referrals SET is_suspicious = 1, status = 'flagged', suspicious_reason = ?, admin_notes = ? WHERE id = ?",
        [input.reason || "Flagged for manual audit", input.reason || "Flagged for manual audit", ref.id]
      );
      return { success: true, message: "Referral flagged as suspicious." };
    }

    await client.query(
      "UPDATE referrals SET is_suspicious = 0, status = 'under_review', suspicious_reason = NULL, admin_notes = COALESCE(?, admin_notes) WHERE id = ?",
      [input.reason || null, ref.id]
    );
    return { success: true, message: "Referral unflagged." };
  });
}

export async function adminReviewSocialPromotionServer(input: {
  adminId: string;
  promotionId: string;
  action: "approve" | "reject";
  rejectionReason?: string;
}) {
  const actorId = await assertAdmin(input.adminId);
  return withTransaction(async (client) => {
    const res = await client.query("SELECT * FROM social_promotions WHERE id = ? LIMIT 1 FOR UPDATE", [input.promotionId]);
    if (res.rows.length === 0) throw new Error("Social promotion submission not found.");
    const promo = res.rows[0];
    if (promo.status === "approved") throw new Error("This submission has already been approved and credited.");

    await writeEarnLearnAuditTx(client, {
      actorId,
      action: `ADMIN_SOCIAL_${input.action.toUpperCase()}`,
      entityType: "social_promotion",
      entityId: promo.id,
      details: { platform: promo.platform, reason: input.rejectionReason || null },
    });

    if (input.action === "reject") {
      const reason = input.rejectionReason?.trim() || "Submission did not meet verification guidelines.";
      await client.query(
        `UPDATE social_promotions
         SET status = 'rejected', rejection_reason = ?, verified_by = ?, verified_at = NOW(), updated_at = NOW()
         WHERE id = ?`,
        [reason, actorId, promo.id]
      );
      await emitNotificationTx(client, {
        userId: promo.user_id,
        dedupeKey: `soc_rej:${promo.id}`,
        title: `${promo.platform.toUpperCase()} Post Needs Updates`,
        message: `Your ${promo.platform} promotion post was not approved: ${reason}`,
        link: "/dashboard?tab=earn-learn",
      });
      return { success: true, message: "Submission rejected." };
    }

    const settings = await getSettingsTx((s, p) => client.query(s, p));
    const rewardPts =
      promo.platform === "linkedin"
        ? settings.linkedin_post_reward_points
        : settings.instagram_post_reward_points;

    const cred = await creditPointsIdempotentTx(client, {
      userId: promo.user_id,
      points: rewardPts,
      sourceType: `${promo.platform}_post`,
      referenceKey: `soc_promo:${promo.id}`,
      description: `Approved ${promo.platform.toUpperCase()} promotion post reward`,
      txType: "credit",
      createdBy: actorId,
    });

    await client.query(
      `UPDATE social_promotions
       SET status = 'approved', points_awarded = ?, rejection_reason = NULL, verified_by = ?, verified_at = NOW(), updated_at = NOW()
       WHERE id = ?`,
      [cred.credited ? rewardPts : 0, actorId, promo.id]
    );

    await emitNotificationTx(client, {
      userId: promo.user_id,
      dedupeKey: `soc_app:${promo.id}`,
      title: `${promo.platform.toUpperCase()} Promotion Approved (+${rewardPts} pts)!`,
      message: `Your ${promo.platform} post was verified. ${rewardPts} points have been added to your wallet.`,
      link: "/dashboard?tab=earn-learn",
    });

    return { success: true, message: `Approved! ${rewardPts} points awarded.` };
  });
}

export async function adminAdjustStudentPointsServer(input: {
  adminId: string;
  userId: string;
  mode: "credit" | "deduct";
  points: number;
  reason: string;
}) {
  const actorId = await assertAdmin(input.adminId);
  const pts = Math.floor(Number(input.points) || 0);
  if (pts <= 0) throw new Error("Points must be greater than zero.");
  const cleanReason = String(input.reason || "").trim();
  if (cleanReason.length < 3) {
    throw new Error("Mandatory adjustment reason is required for audit logs.");
  }

  return withTransaction(async (client) => {
    await ensureStudentEarnLearnAccountTx(client, input.userId);
    if (input.mode === "credit") {
      await creditPointsIdempotentTx(client, {
        userId: input.userId,
        points: pts,
        sourceType: "admin_adjustment",
        referenceKey: `adm_credit:${crypto.randomUUID()}`,
        description: cleanReason,
        txType: "adjustment",
        createdBy: actorId,
      });
      await emitNotificationTx(client, {
        userId: input.userId,
        dedupeKey: `adm_cr:${crypto.randomUUID()}`,
        title: `+${pts} Points Credited by Admin`,
        message: cleanReason,
        link: "/dashboard?tab=earn-learn",
      });
    } else {
      const wRes = await client.query("SELECT available_points FROM points_wallets WHERE user_id = ? FOR UPDATE", [input.userId]);
      const avail = Number(wRes.rows[0]?.available_points || 0);
      if (avail < pts) throw new Error(`Student only has ${avail} available points.`);
      await client.query(
        "UPDATE points_wallets SET available_points = available_points - ?, expired_points = expired_points + ?, updated_at = NOW() WHERE user_id = ?",
        [pts, pts, input.userId]
      );
      await client.query(
        `INSERT INTO points_transactions (id, user_id, tx_type, source_type, points, description, status, created_by)
         VALUES (?, ?, 'debit', 'admin_adjustment', ?, ?, 'completed', ?)`,
        [crypto.randomUUID(), input.userId, pts, cleanReason, actorId]
      );
      await recomputeStudentLeaderboardAndBadgesTx(client, input.userId);
      await emitNotificationTx(client, {
        userId: input.userId,
        dedupeKey: `adm_deb:${crypto.randomUUID()}`,
        title: `Wallet Adjustment: -${pts} Points`,
        message: cleanReason,
        link: "/dashboard?tab=earn-learn",
      });
    }

    await writeEarnLearnAuditTx(client, {
      actorId,
      action: `ADMIN_ADJUST_POINTS_${input.mode.toUpperCase()}`,
      entityType: "points_wallet",
      entityId: input.userId,
      details: { points: pts, reason: cleanReason },
    });

    return { success: true };
  });
}

export async function adminReverseTransactionServer(input: {
  adminId: string;
  txId: string;
  reason: string;
}) {
  const actorId = await assertAdmin(input.adminId);
  const cleanReason = String(input.reason || "").trim();
  if (cleanReason.length < 3) {
    throw new Error("A mandatory reason is required to reverse a points transaction.");
  }

  return withTransaction(async (client) => {
    const txRes = await client.query("SELECT * FROM points_transactions WHERE id = ? LIMIT 1 FOR UPDATE", [input.txId]);
    if (txRes.rows.length === 0) throw new Error("Transaction not found.");
    const tx = txRes.rows[0];
    if (tx.status === "reversed" || tx.tx_type === "reversal") {
      throw new Error("This transaction has already been reversed.");
    }

    const pts = Math.max(0, Number(tx.points || 0));
    const wRes = await client.query("SELECT * FROM points_wallets WHERE user_id = ? FOR UPDATE", [tx.user_id]);
    const wallet = wRes.rows[0];
    if (!wallet) throw new Error("Student wallet not found.");

    const wasCreditLike = ["credit", "milestone", "adjustment", "release"].includes(String(tx.tx_type));
    if (wasCreditLike) {
      if (Number(wallet.available_points) < pts) {
        throw new Error(`Cannot reverse ${pts} pts: student only has ${wallet.available_points} available points remaining.`);
      }
      await client.query(
        `UPDATE points_wallets
         SET total_earned = GREATEST(0, total_earned - ?),
             available_points = available_points - ?,
             updated_at = NOW()
         WHERE user_id = ?`,
        [pts, pts, tx.user_id]
      );
    } else if (tx.tx_type === "debit") {
      await client.query(
        `UPDATE points_wallets
         SET available_points = available_points + ?,
             redeemed_points = GREATEST(0, redeemed_points - ?),
             updated_at = NOW()
         WHERE user_id = ?`,
        [pts, pts, tx.user_id]
      );
    }

    await client.query("UPDATE points_transactions SET status = 'reversed' WHERE id = ?", [tx.id]);
    await client.query(
      `INSERT INTO points_transactions (
        id, user_id, tx_type, source_type, reference_key, reversed_tx_id, points, description, status, created_by
      ) VALUES (?, ?, 'reversal', ?, ?, ?, ?, ?, 'completed', ?)`,
      [
        crypto.randomUUID(),
        tx.user_id,
        `reversal:${tx.source_type}`,
        `rev:${tx.id}`,
        tx.id,
        pts,
        `Reversal (${cleanReason}): ${tx.description}`,
        actorId,
      ]
    );

    await recomputeStudentLeaderboardAndBadgesTx(client, tx.user_id);

    await writeEarnLearnAuditTx(client, {
      actorId,
      action: "ADMIN_REVERSE_TRANSACTION",
      entityType: "points_transaction",
      entityId: tx.id,
      details: { targetUserId: tx.user_id, points: pts, originalType: tx.tx_type, reason: cleanReason },
    });

    await emitNotificationTx(client, {
      userId: tx.user_id,
      dedupeKey: `tx_rev:${tx.id}`,
      title: `Wallet Transaction Reversed (${pts} pts)`,
      message: `Reason: ${cleanReason}`,
      link: "/dashboard?tab=earn-learn",
    });

    return { success: true };
  });
}

export async function adminRevokeVoucherServer(input: {
  adminId: string;
  voucherId: string;
  reason: string;
}) {
  const actorId = await assertAdmin(input.adminId);
  const cleanReason = String(input.reason || "").trim();
  if (cleanReason.length < 3) {
    throw new Error("A mandatory reason is required to revoke a voucher.");
  }

  return withTransaction(async (client) => {
    const vRes = await client.query("SELECT * FROM reward_vouchers WHERE id = ? LIMIT 1 FOR UPDATE", [input.voucherId]);
    if (vRes.rows.length === 0) throw new Error("Voucher not found.");
    const v = vRes.rows[0];
    if (v.status === "used") throw new Error("Cannot revoke a voucher that has already been redeemed.");

    await client.query(
      `UPDATE reward_vouchers
       SET status = 'revoked', revoked_by = ?, revoked_reason = ?, revoked_at = NOW(), updated_at = NOW()
       WHERE id = ?`,
      [actorId, cleanReason, v.id]
    );
    await client.query("UPDATE coupons SET is_active = 0 WHERE UPPER(code) = UPPER(?)", [v.voucher_code]);

    await writeEarnLearnAuditTx(client, {
      actorId,
      action: "ADMIN_REVOKE_VOUCHER",
      entityType: "reward_voucher",
      entityId: v.voucher_code,
      details: { userId: v.user_id, reason: cleanReason },
    });

    await emitNotificationTx(client, {
      userId: v.user_id,
      dedupeKey: `v_rev:${v.id}`,
      title: `Voucher Revoked: ${v.voucher_code}`,
      message: `Your reward voucher ${v.voucher_code} was revoked by admin: ${cleanReason}`,
      link: "/dashboard?tab=earn-learn",
    });

    return { success: true };
  });
}

export async function adminReviewRewardClaimServer(input: {
  adminId: string;
  claimId: string;
  status: "approved" | "rejected" | "completed";
  adminNote?: string;
}) {
  const actorId = await assertAdmin(input.adminId);
  return withTransaction(async (client) => {
    const cRes = await client.query("SELECT * FROM reward_claims WHERE id = ? LIMIT 1 FOR UPDATE", [input.claimId]);
    if (cRes.rows.length === 0) throw new Error("Claim not found.");
    const claim = cRes.rows[0];
    if (claim.status === "rejected") throw new Error("Already rejected and refunded.");
    const settings = await getSettingsTx((s, p) => client.query(s, p));

    let generatedCode = claim.generated_coupon_code;
    if ((input.status === "approved" || input.status === "completed") && !generatedCode) {
      generatedCode = `SKXREW-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      const expiresSql = new Date(Date.now() + settings.voucher_expiry_days * 86400 * 1000)
        .toISOString()
        .slice(0, 19)
        .replace("T", " ");
      await client.query(
        `INSERT INTO reward_vouchers (
          id, voucher_code, user_id, reward_id, claim_id, title, discount_type, discount_value,
          eligible_platform, eligible_target, max_uses, uses_count, status, expires_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'percentage', 50, 'both', 'all', 1, 0, 'active', ?)`,
        [crypto.randomUUID(), generatedCode, claim.user_id, claim.reward_id || null, claim.id, claim.reward_title, expiresSql]
      );
      await client.query(
        `INSERT INTO coupons (id, code, description, discount_type, discount_value, applies_to, max_uses, single_use_per_user, expires_at, is_active, created_by)
         VALUES (?, ?, ?, 'percentage', 50, 'both', 1, 1, ?, 1, ?)`,
        [crypto.randomUUID(), generatedCode, `Approved Reward Claim: ${claim.reward_title}`, expiresSql, actorId]
      );
    }

    if (input.status === "rejected") {
      await client.query(
        `UPDATE points_wallets
         SET available_points = available_points + ?,
             redeemed_points = GREATEST(0, redeemed_points - ?),
             updated_at = NOW()
         WHERE user_id = ?`,
        [Number(claim.points_spent), Number(claim.points_spent), claim.user_id]
      );
      await client.query(
        `INSERT INTO points_transactions (id, user_id, tx_type, source_type, reference_key, points, description, status, created_by)
         VALUES (?, ?, 'credit', 'reward_claim_refund', ?, ?, ?, 'completed', ?)`,
        [crypto.randomUUID(), claim.user_id, `refund:${claim.id}`, Number(claim.points_spent), `Refunded rejected claim: ${claim.reward_title}`, actorId]
      );
    }

    await client.query(
      `UPDATE reward_claims
       SET status = ?, admin_note = ?, generated_coupon_code = COALESCE(?, generated_coupon_code),
           reviewed_by = ?, reviewed_at = NOW(), updated_at = NOW()
       WHERE id = ?`,
      [input.status, input.adminNote || null, generatedCode, actorId, claim.id]
    );

    await writeEarnLearnAuditTx(client, {
      actorId,
      action: `ADMIN_CLAIM_${input.status.toUpperCase()}`,
      entityType: "reward_claim",
      entityId: claim.id,
      details: { userId: claim.user_id, generatedCode, note: input.adminNote || null },
    });

    await emitNotificationTx(client, {
      userId: claim.user_id,
      dedupeKey: `claim_${input.status}:${claim.id}`,
      title: input.status === "rejected" ? "Reward Claim Refunded" : `Reward Claim Approved (${generatedCode})`,
      message:
        input.status === "rejected"
          ? `Your ${claim.points_spent} pts claim "${claim.reward_title}" was refunded to your wallet.`
          : `Voucher ${generatedCode} is now active in your Rewards & Vouchers tab.`,
      link: "/dashboard?tab=earn-learn",
    });

    return { success: true, generatedCode };
  });
}

export async function adminSaveEarnLearnSettingsServer(input: {
  adminId: string;
  settings: Partial<EarnLearnSettings>;
}) {
  const actorId = await assertAdmin(input.adminId);
  const s = input.settings;
  await ensureEarnLearnUnifiedSchema();
  await dbQuery("INSERT IGNORE INTO earn_learn_settings (id) VALUES ('default')");
  await dbQuery(
    `UPDATE earn_learn_settings SET
      referral_points_reward = COALESCE(?, referral_points_reward),
      bonus_referral_points = COALESCE(?, bonus_referral_points),
      new_student_discount_pct = COALESCE(?, new_student_discount_pct),
      high_point_threshold = COALESCE(?, high_point_threshold),
      high_point_discount_pct = COALESCE(?, high_point_discount_pct),
      high_point_offer_valid_days = COALESCE(?, high_point_offer_valid_days),
      high_point_max_redemptions = COALESCE(?, high_point_max_redemptions),
      linkedin_post_reward_points = COALESCE(?, linkedin_post_reward_points),
      instagram_post_reward_points = COALESCE(?, instagram_post_reward_points),
      acquisition_milestone_50_points = COALESCE(?, acquisition_milestone_50_points),
      acquisition_milestone_100_points = COALESCE(?, acquisition_milestone_100_points),
      min_claim_points = COALESCE(?, min_claim_points),
      qualifying_action = COALESCE(?, qualifying_action),
      attribution_window_days = COALESCE(?, attribution_window_days),
      voucher_expiry_days = COALESCE(?, voucher_expiry_days),
      leaderboard_policy = COALESCE(?, leaderboard_policy),
      updated_by = ?
     WHERE id = 'default'`,
    [
      s.referral_points_reward ?? null,
      s.bonus_referral_points ?? null,
      s.new_student_discount_pct ?? null,
      s.high_point_threshold ?? null,
      s.high_point_discount_pct ?? null,
      s.high_point_offer_valid_days ?? null,
      s.high_point_max_redemptions ?? null,
      s.linkedin_post_reward_points ?? null,
      s.instagram_post_reward_points ?? null,
      s.acquisition_milestone_50_points ?? null,
      s.acquisition_milestone_100_points ?? null,
      s.min_claim_points ?? null,
      s.qualifying_action ?? null,
      s.attribution_window_days ?? null,
      s.voucher_expiry_days ?? null,
      s.leaderboard_policy ?? null,
      actorId,
    ]
  );
  await dbQuery(
    `INSERT INTO earn_learn_audit_logs (id, actor_id, action, entity_type, entity_id, details)
     VALUES (?, ?, 'ADMIN_UPDATE_SETTINGS', 'earn_learn_settings', 'default', ?)`,
    [crypto.randomUUID(), actorId, JSON.stringify(s)]
  ).catch(() => {});
  return { success: true };
}

export async function adminUpsertBadgeThresholdServer(input: {
  adminId: string;
  badgeKey: string;
  thresholdValue: number;
  isActive: boolean;
}) {
  const actorId = await assertAdmin(input.adminId);
  const threshold = Math.max(1, Math.floor(Number(input.thresholdValue) || 1));
  await dbQuery(
    `UPDATE achievement_badges SET threshold_value = ?, is_active = ?, updated_at = NOW() WHERE badge_key = ?`,
    [threshold, input.isActive ? 1 : 0, input.badgeKey]
  );
  await dbQuery(
    `INSERT INTO earn_learn_audit_logs (id, actor_id, action, entity_type, entity_id, details)
     VALUES (?, ?, 'ADMIN_UPSERT_BADGE', 'achievement_badge', ?, ?)`,
    [crypto.randomUUID(), actorId, input.badgeKey, JSON.stringify({ threshold, isActive: input.isActive })]
  ).catch(() => {});
  return { success: true };
}

export async function adminUpsertRewardServer(input: {
  adminId: string;
  id?: string;
  title: string;
  category: string;
  description: string;
  pointsRequired: number;
  discountPct: number;
  discountType?: "percentage" | "fixed" | "free";
  discountAmount?: number;
  minPurchaseAmount?: number;
  eligiblePlatform?: "both" | "internship" | "course";
  eligibleTarget?: "all" | "certificate" | "premium_plan" | "course";
  validityDays?: number;
  stockCount: number;
  imageBadge?: string;
  isActive: boolean;
}) {
  const actorId = await assertAdmin(input.adminId);
  await ensureEarnLearnUnifiedSchema();
  const dType = input.discountType || (Number(input.discountPct) >= 100 ? "free" : "percentage");
  const dAmt = Number(input.discountAmount || 0);
  const minAmt = Number(input.minPurchaseAmount || 0);
  const plat = input.eligiblePlatform || "both";
  const tgt = input.eligibleTarget || "all";
  const valDays = Math.max(1, Number(input.validityDays || 90));

  if (input.id) {
    await dbQuery(
      `UPDATE rewards SET title = ?, category = ?, description = ?, points_required = ?, discount_pct = ?,
       discount_type = ?, discount_amount = ?, min_purchase_amount = ?, eligible_platform = ?, eligible_target = ?, validity_days = ?,
       stock_count = ?, image_badge = ?, is_active = ? WHERE id = ?`,
      [input.title, input.category, input.description, input.pointsRequired, input.discountPct, dType, dAmt, minAmt, plat, tgt, valDays, input.stockCount, input.imageBadge || null, input.isActive ? 1 : 0, input.id]
    );
    await dbQuery(
      `INSERT INTO earn_learn_audit_logs (id, actor_id, action, entity_type, entity_id, details)
       VALUES (?, ?, 'ADMIN_UPDATE_REWARD', 'reward', ?, ?)`,
      [crypto.randomUUID(), actorId, input.id, JSON.stringify({ title: input.title, pointsRequired: input.pointsRequired })]
    ).catch(() => {});
    return { success: true, id: input.id };
  }
  const id = crypto.randomUUID();
  await dbQuery(
    `INSERT INTO rewards (id, title, category, description, points_required, discount_pct, discount_type, discount_amount, min_purchase_amount, eligible_platform, eligible_target, validity_days, stock_count, image_badge, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, input.title, input.category, input.description, input.pointsRequired, input.discountPct, dType, dAmt, minAmt, plat, tgt, valDays, input.stockCount, input.imageBadge || null, input.isActive ? 1 : 0]
  );
  await dbQuery(
    `INSERT INTO earn_learn_audit_logs (id, actor_id, action, entity_type, entity_id, details)
     VALUES (?, ?, 'ADMIN_CREATE_REWARD', 'reward', ?, ?)`,
    [crypto.randomUUID(), actorId, id, JSON.stringify({ title: input.title, pointsRequired: input.pointsRequired })]
  ).catch(() => {});
  return { success: true, id };
}

export async function adminDeleteRewardServer(input: { adminId: string; id: string }) {
  const actorId = await assertAdmin(input.adminId);
  await dbQuery("DELETE FROM rewards WHERE id = ?", [input.id]);
  await dbQuery(
    `INSERT INTO earn_learn_audit_logs (id, actor_id, action, entity_type, entity_id, details)
     VALUES (?, ?, 'ADMIN_DELETE_REWARD', 'reward', ?, '{}')`,
    [crypto.randomUUID(), actorId, input.id]
  ).catch(() => {});
  return { success: true };
}

export async function adminUpsertDiscountCampaignServer(input: {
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
}) {
  await assertAdmin(input.adminId);
  const expires = input.expiresAt ? new Date(input.expiresAt).toISOString().slice(0, 19).replace("T", " ") : null;
  if (input.id) {
    await dbQuery(
      `UPDATE discount_campaigns SET name = ?, tier_level = ?, discount_pct = ?, required_points = ?, required_referrals = ?, applies_to = ?, max_redemptions_per_user = ?, expires_at = ?, is_active = ? WHERE id = ?`,
      [input.name, input.tierLevel, input.discountPct, input.requiredPoints, input.requiredReferrals, input.appliesTo, input.maxRedemptionsPerUser, expires, input.isActive ? 1 : 0, input.id]
    );
    return { success: true, id: input.id };
  }
  const id = crypto.randomUUID();
  await dbQuery(
    `INSERT INTO discount_campaigns (id, name, tier_level, discount_pct, required_points, required_referrals, applies_to, max_redemptions_per_user, expires_at, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, input.name, input.tierLevel, input.discountPct, input.requiredPoints, input.requiredReferrals, input.appliesTo, input.maxRedemptionsPerUser, expires, input.isActive ? 1 : 0]
  );
  return { success: true, id };
}

export async function adminDeleteDiscountCampaignServer(input: { adminId: string; id: string }) {
  await assertAdmin(input.adminId);
  await dbQuery("DELETE FROM discount_campaigns WHERE id = ?", [input.id]);
  return { success: true };
}

export async function attachReferralAfterSignupServer(input: {
  referredUserId: string;
  referredEmail?: string | null;
  referredPhone?: string | null;
  referredName?: string | null;
  referralCode?: string | null;
  campaignSlug?: string | null;
  sourcePlatform?: string | null;
  attributionToken?: string | null;
  landingUrl?: string | null;
}) {
  if (!input.referralCode && !input.campaignSlug && !input.attributionToken) {
    return { attached: false };
  }
  return withTransaction(async (client) => {
    await ensureStudentEarnLearnAccountTx(client, input.referredUserId, input.referredName);
    return attachReferralOnSignupOrApplyTx(client, input);
  });
}
