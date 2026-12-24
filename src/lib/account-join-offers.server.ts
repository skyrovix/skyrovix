import crypto from "node:crypto";
import { dbQuery, withTransaction, type DbTransactionClient } from "./db.server";

export interface AccountJoinOfferRow {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  offer_code: string;
  discount_pct: number;
  status: "active" | "applied" | "redeemed" | "expired" | "revoked";
  applied_application_id: string | null;
  email_status: "pending" | "sent" | "failed" | "skipped";
  email_error: string | null;
  email_sent_at: string | null;
  expires_at: string | null;
  redeemed_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AccountJoinOfferSettings {
  is_enabled: boolean;
  auto_send_on_signup: boolean;
  min_account_age_days: number;
  discount_pct: number;
  validity_days: number;
  email_subject: string;
  email_message: string;
}

const DEFAULT_OFFER_SUBJECT =
  "Exclusive 50% OFF Certificate Fee — Apply for Your Skyrovix Internship Today!";
const DEFAULT_OFFER_MESSAGE =
  "We noticed you registered your Skyrovix student account earlier — now apply for your first real-world virtual internship and enjoy an exclusive 50% OFF on your official Certificate Fee upon completion.";

let schemaEnsured = false;

export async function ensureAccountJoinOffersSchema() {
  if (schemaEnsured) return;

  await dbQuery(`
    CREATE TABLE IF NOT EXISTS account_join_offers (
      id VARCHAR(64) PRIMARY KEY,
      user_id VARCHAR(64) NOT NULL UNIQUE,
      email VARCHAR(255) NOT NULL,
      full_name VARCHAR(255) NULL,
      offer_code VARCHAR(48) NOT NULL UNIQUE,
      discount_pct INT NOT NULL DEFAULT 50,
      status VARCHAR(32) NOT NULL DEFAULT 'active',
      applied_application_id VARCHAR(64) NULL,
      email_status VARCHAR(32) NOT NULL DEFAULT 'pending',
      email_error TEXT NULL,
      email_sent_at DATETIME NULL,
      expires_at DATETIME NULL,
      redeemed_at DATETIME NULL,
      created_by VARCHAR(64) NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      KEY idx_ajo_status (status),
      KEY idx_ajo_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await dbQuery(`
    CREATE TABLE IF NOT EXISTS account_join_offer_settings (
      id INT PRIMARY KEY,
      is_enabled TINYINT(1) NOT NULL DEFAULT 1,
      auto_send_on_signup TINYINT(1) NOT NULL DEFAULT 0,
      min_account_age_days INT NOT NULL DEFAULT 1,
      discount_pct INT NOT NULL DEFAULT 50,
      validity_days INT NOT NULL DEFAULT 14,
      email_subject VARCHAR(255) NOT NULL,
      email_message TEXT NOT NULL,
      updated_by VARCHAR(64) NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  try {
    const colRes = await dbQuery("SHOW COLUMNS FROM account_join_offer_settings LIKE 'min_account_age_days'");
    if (colRes.rows.length === 0) {
      await dbQuery("ALTER TABLE account_join_offer_settings ADD COLUMN min_account_age_days INT NOT NULL DEFAULT 1 AFTER auto_send_on_signup");
    }
  } catch {
    // Column already present
  }

  await dbQuery(
    `INSERT IGNORE INTO account_join_offer_settings
      (id, is_enabled, auto_send_on_signup, min_account_age_days, discount_pct, validity_days, email_subject, email_message)
     VALUES (1, 1, 0, 1, 50, 14, ?, ?)`,
    [DEFAULT_OFFER_SUBJECT, DEFAULT_OFFER_MESSAGE]
  );

  // Ensure existing row keeps auto_send_on_signup disabled (brand-new accounts never receive it)
  await dbQuery("UPDATE account_join_offer_settings SET auto_send_on_signup = 0 WHERE id = 1");

  schemaEnsured = true;
}

function generatePersonalJoinCode(discountPct: number): string {
  const token = crypto.randomBytes(4).toString("hex").toUpperCase().slice(0, 6);
  return `JOIN${Math.max(10, Math.min(99, Math.round(discountPct)))}-${token}`;
}

function toMysqlDate(d: Date): string {
  return d.toISOString().slice(0, 19).replace("T", " ");
}

async function createOfferNotification(params: {
  userId: string;
  offerCode: string;
  discountPct: number;
  expiresAt?: string | null;
}) {
  try {
    const title = `Exclusive ${params.discountPct}% OFF Certificate Fee Offer!`;
    const exp = params.expiresAt
      ? ` Valid until ${new Date(params.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}.`
      : "";
    const message = `Join your first Skyrovix internship using code ${params.offerCode} to unlock ${params.discountPct}% OFF on your verified Certificate Fee.${exp}`;
    const link = `/internship?offer=${encodeURIComponent(params.offerCode)}`;

    const existing = await dbQuery(
      "SELECT id FROM user_notifications WHERE user_id = ? AND link = ? LIMIT 1",
      [params.userId, link]
    );
    if (existing.rows.length > 0) return;

    await dbQuery(
      `INSERT INTO user_notifications (id, user_id, title, message, type, is_read, link, created_at)
       VALUES (?, ?, ?, ?, 'promotion', 0, ?, NOW())`,
      [crypto.randomUUID(), params.userId, title, message, link]
    );
  } catch {
    // Non-fatal if notifications table isn't initialized yet
  }
}

export async function getAccountJoinOfferSettingsServer(): Promise<AccountJoinOfferSettings> {
  await ensureAccountJoinOffersSchema();
  const res = await dbQuery("SELECT * FROM account_join_offer_settings WHERE id = 1 LIMIT 1");
  const row = res.rows[0];
  return {
    is_enabled: Boolean(row?.is_enabled ?? 1),
    auto_send_on_signup: false,
    min_account_age_days: Math.max(0, Number(row?.min_account_age_days ?? 1)),
    discount_pct: Number(row?.discount_pct ?? 50),
    validity_days: Number(row?.validity_days ?? 14),
    email_subject: row?.email_subject || DEFAULT_OFFER_SUBJECT,
    email_message: row?.email_message || DEFAULT_OFFER_MESSAGE,
  };
}

export async function updateAccountJoinOfferSettingsAdminServer(input: {
  adminId: string;
  isEnabled: boolean;
  minAccountAgeDays: number;
  discountPct: number;
  validityDays: number;
  emailSubject: string;
  emailMessage: string;
}) {
  const { checkIsAdmin } = await import("./fee-service.server");
  if (!(await checkIsAdmin(input.adminId))) {
    throw new Error("Unauthorized: Admin privileges required");
  }
  await ensureAccountJoinOffersSchema();
  const minAgeDays = Math.min(365, Math.max(0, Math.round(Number(input.minAccountAgeDays) ?? 1)));
  const pct = Math.min(95, Math.max(5, Math.round(Number(input.discountPct) || 50)));
  const days = Math.min(180, Math.max(1, Math.round(Number(input.validityDays) || 14)));
  const subj = (input.emailSubject || DEFAULT_OFFER_SUBJECT).trim().slice(0, 250);
  const msg = (input.emailMessage || DEFAULT_OFFER_MESSAGE).trim();

  await dbQuery(
    `UPDATE account_join_offer_settings
     SET is_enabled = ?, auto_send_on_signup = 0, min_account_age_days = ?, discount_pct = ?, validity_days = ?, email_subject = ?, email_message = ?, updated_by = ?
     WHERE id = 1`,
    [input.isEnabled ? 1 : 0, minAgeDays, pct, days, subj, msg, input.adminId]
  );

  return getAccountJoinOfferSettingsServer();
}

/**
 * Auto-issuance on fresh signup is intentionally disabled:
 * The 50% Certificate Fee joining offer is strictly for older registered accounts without applications.
 */
export async function issueAutoJoinOfferOnSignupServer(_input: {
  userId: string;
  email: string;
  fullName: string;
}): Promise<AccountJoinOfferRow | null> {
  return null;
}

export async function getStudentJoinOfferStatusServer(_userId?: string): Promise<{
  hasApplications: boolean;
  offer: AccountJoinOfferRow | null;
}> {
  const { requireAuthenticatedSession } = await import("./server-auth.server");
  const sessionUser = await requireAuthenticatedSession();
  const userId = sessionUser.id;
  await ensureAccountJoinOffersSchema();

  const [appCntRes, offerRes] = await Promise.all([
    dbQuery("SELECT COUNT(*) AS cnt FROM public.applications WHERE user_id = ?", [userId]),
    dbQuery("SELECT * FROM account_join_offers WHERE user_id = ? LIMIT 1", [userId]),
  ]);

  const hasApplications = Number(appCntRes.rows[0]?.cnt || 0) > 0;
  let offer: AccountJoinOfferRow | null = (offerRes.rows[0] as AccountJoinOfferRow) ?? null;

  if (offer && offer.status === "active" && offer.expires_at && new Date(offer.expires_at).getTime() < Date.now()) {
    await dbQuery("UPDATE account_join_offers SET status = 'expired' WHERE id = ? AND status = 'active'", [offer.id]);
    offer = { ...offer, status: "expired" };
  }

  return { hasApplications, offer };
}

/**
 * Validates a personal joining offer code strictly for its invited owner and Certificate Fee discount.
 */
export async function validateAccountJoinOfferServer(input: {
  code: string;
  userId?: string | null;
  applicationId?: string | null;
  target: "certificate" | "application" | "premium_plan";
  originalAmount: number;
}): Promise<{
  matched: boolean;
  valid: boolean;
  code?: string;
  discountPct?: number;
  discountAmount?: number;
  originalAmount?: number;
  finalAmount?: number;
  label?: string;
  error?: string;
}> {
  await ensureAccountJoinOffersSchema();
  const cleanCode = input.code.trim().toUpperCase();
  const res = await dbQuery(
    "SELECT * FROM account_join_offers WHERE UPPER(offer_code) = ? LIMIT 1",
    [cleanCode]
  );

  if (res.rows.length === 0) {
    return { matched: false, valid: false };
  }

  const offer = res.rows[0] as AccountJoinOfferRow;

  if (!input.userId || String(offer.user_id) !== String(input.userId)) {
    return {
      matched: true,
      valid: false,
      error: "This 50% Certificate Fee joining offer is exclusive to the invited student account.",
    };
  }

  if (offer.status === "revoked") {
    return { matched: true, valid: false, error: "This joining offer has been revoked." };
  }
  if (offer.status === "redeemed") {
    return { matched: true, valid: false, error: "You have already redeemed this 50% Certificate Fee offer." };
  }
  if (offer.status === "expired" || (offer.status === "active" && offer.expires_at && new Date(offer.expires_at).getTime() < Date.now())) {
    if (offer.status === "active") {
      await dbQuery("UPDATE account_join_offers SET status = 'expired' WHERE id = ? AND status = 'active'", [offer.id]);
    }
    return { matched: true, valid: false, error: "Your exclusive joining offer has expired." };
  }

  // If still 'active' (before joining first internship), user must have 0 applications
  if (offer.status === "active") {
    const appCntRes = await dbQuery(
      "SELECT COUNT(*) AS cnt FROM public.applications WHERE user_id = ?",
      [input.userId]
    );
    if (Number(appCntRes.rows[0]?.cnt || 0) > 0) {
      return {
        matched: true,
        valid: false,
        error: "Account-only joining offer can only be claimed before your first internship application.",
      };
    }
  }

  // If already 'applied' to a specific application, restrict usage strictly to that application
  if (offer.status === "applied") {
    if (input.applicationId && offer.applied_application_id && String(offer.applied_application_id) !== String(input.applicationId)) {
      return {
        matched: true,
        valid: false,
        error: "This joining offer is locked to your first Skyrovix internship application.",
      };
    }
    if (input.target === "application" && !input.applicationId) {
      return {
        matched: true,
        valid: false,
        error: "This joining offer has already been applied to your first internship.",
      };
    }
  }

  if (input.target === "premium_plan") {
    return {
      matched: true,
      valid: false,
      error: "This joining offer provides 50% OFF on the Certificate Fee.",
    };
  }

  const pct = Math.min(100, Math.max(1, Number(offer.discount_pct || 50)));
  const originalAmount = Math.max(0, Number(input.originalAmount) || 0);
  const discountAmount = Math.min(originalAmount, Math.round((originalAmount * pct) / 100));

  return {
    matched: true,
    valid: true,
    code: offer.offer_code,
    discountPct: pct,
    discountAmount,
    originalAmount,
    finalAmount: Math.max(0, originalAmount - discountAmount),
    label: `${pct}% OFF Certificate Fee (Existing Account Joining Offer)`,
  };
}

/**
 * Inside submitApplicationServer transaction:
 * Binds an eligible account-only user's personal joining offer onto their FIRST internship application.
 */
export async function bindAccountJoinOfferOnApplicationTx(
  client: DbTransactionClient,
  params: {
    userId: string;
    applicationId: string;
    providedCouponCode?: string | null;
  }
): Promise<{ appliedOfferCode: string | null }> {
  // Check prior application count (must be 0 before this new insert completes — insert hasn't run yet)
  const priorRes = await client.query(
    "SELECT COUNT(*) AS cnt FROM public.applications WHERE user_id = $1",
    [params.userId]
  );
  if (Number(priorRes.rows[0]?.cnt || 0) > 0) {
    return { appliedOfferCode: null };
  }

  const offerRes = await client.query(
    "SELECT * FROM account_join_offers WHERE user_id = $1 AND status = 'active' LIMIT 1 FOR UPDATE",
    [params.userId]
  );
  if (offerRes.rows.length === 0) return { appliedOfferCode: null };

  const offer = offerRes.rows[0] as AccountJoinOfferRow;
  if (offer.expires_at && new Date(offer.expires_at).getTime() < Date.now()) {
    await client.query("UPDATE account_join_offers SET status = 'expired' WHERE id = $1", [offer.id]);
    return { appliedOfferCode: null };
  }

  // Only bind if student entered their offer code OR didn't enter an overriding coupon code
  const provided = (params.providedCouponCode || "").trim().toUpperCase();
  if (provided && provided !== offer.offer_code.toUpperCase()) {
    return { appliedOfferCode: null };
  }

  await client.query(
    "UPDATE account_join_offers SET status = 'applied', applied_application_id = $1, updated_at = NOW() WHERE id = $2",
    [params.applicationId, offer.id]
  );

  return { appliedOfferCode: offer.offer_code };
}

/**
 * Marks a locked account joining offer as 'redeemed' once the Certificate payment is finalized.
 */
export async function markAccountJoinOfferRedeemedTx(
  client: DbTransactionClient,
  params: {
    userId?: string | null;
    applicationId: string;
  }
) {
  try {
    await client.query(
      `UPDATE account_join_offers
       SET status = 'redeemed', redeemed_at = COALESCE(redeemed_at, NOW()), updated_at = NOW()
       WHERE applied_application_id = $1 AND status IN ('active', 'applied')
       ${params.userId ? "AND user_id = $2" : ""}`,
      params.userId ? [params.applicationId, params.userId] : [params.applicationId]
    );
  } catch {
    // Non-fatal if table not yet populated
  }
}

export async function getAccountOnlyStudentsAdminServer(adminId: string) {
  const { checkIsAdmin } = await import("./fee-service.server");
  if (!(await checkIsAdmin(adminId))) {
    throw new Error("Unauthorized: Admin privileges required");
  }
  await ensureAccountJoinOffersSchema();

  const settings = await getAccountJoinOfferSettingsServer();
  const minAgeHours = Math.max(0, Number(settings.min_account_age_days || 0) * 24);

  const studentsRes = await dbQuery(`
    SELECT
      p.id AS user_id,
      p.email,
      p.full_name,
      p.phone,
      p.college,
      p.created_at AS registered_at,
      TIMESTAMPDIFF(HOUR, p.created_at, NOW()) AS account_age_hours,
      TIMESTAMPDIFF(DAY, p.created_at, NOW()) AS account_age_days,
      (SELECT COUNT(*) FROM public.applications a WHERE a.user_id = p.id) AS app_count,
      ajo.id AS offer_id,
      ajo.offer_code,
      ajo.discount_pct,
      ajo.status AS offer_status,
      ajo.applied_application_id,
      ajo.email_status,
      ajo.email_error,
      ajo.email_sent_at,
      ajo.expires_at,
      ajo.redeemed_at
    FROM public.profiles p
    LEFT JOIN account_join_offers ajo ON ajo.user_id = p.id
    WHERE NOT EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = p.id AND ur.role IN ('admin', 'super_admin')
    )
    AND (
      (SELECT COUNT(*) FROM public.applications a WHERE a.user_id = p.id) = 0
      OR ajo.id IS NOT NULL
    )
    ORDER BY p.created_at ASC
  `);

  const allRows = studentsRes.rows as Array<any>;
  const excludedNewAccountsCount = allRows.filter(
    (r) => !r.offer_id && Number(r.app_count || 0) === 0 && Number(r.account_age_hours || 0) < minAgeHours
  ).length;

  // Exclude brand-new signups younger than min_account_age_days unless they already have an offer record
  const rows = allRows
    .filter((r) => Boolean(r.offer_id) || Number(r.account_age_hours || 0) >= minAgeHours)
    .map((r) => ({
      ...r,
      is_eligible_older_account:
        Number(r.app_count || 0) === 0 && Number(r.account_age_hours || 0) >= minAgeHours,
    }));

  const accountOnlyCount = rows.filter((r) => Number(r.app_count || 0) === 0).length;
  const offersSentCount = rows.filter((r) => Boolean(r.offer_id) && r.email_status === "sent").length;
  const convertedCount = rows.filter(
    (r) =>
      r.offer_status === "applied" ||
      r.offer_status === "redeemed" ||
      (Boolean(r.offer_id) && Number(r.app_count || 0) > 0)
  ).length;
  const redeemedCount = rows.filter((r) => r.offer_status === "redeemed").length;

  return {
    students: rows,
    stats: {
      accountOnlyCount,
      excludedNewAccountsCount,
      offersSentCount,
      convertedCount,
      redeemedCount,
      conversionRate: offersSentCount > 0 ? Math.round((convertedCount / offersSentCount) * 100) : 0,
    },
    settings,
  };
}

export async function sendAccountJoinOffersAdminServer(input: {
  adminId: string;
  userIds: string[];
  discountPct?: number;
  validityDays?: number;
  customSubject?: string;
  customMessage?: string;
}) {
  const { checkIsAdmin } = await import("./fee-service.server");
  if (!(await checkIsAdmin(input.adminId))) {
    throw new Error("Unauthorized: Admin privileges required");
  }
  await ensureAccountJoinOffersSchema();

  if (!input.userIds || input.userIds.length === 0) {
    throw new Error("Please select at least one registered account.");
  }

  const settings = await getAccountJoinOfferSettingsServer();
  const pct = Math.min(95, Math.max(5, Math.round(Number(input.discountPct ?? settings.discount_pct) || 50)));
  const days = Math.min(180, Math.max(1, Math.round(Number(input.validityDays ?? settings.validity_days) || 14)));
  const expiresDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const expiresMysql = toMysqlDate(expiresDate);

  const { sendAccountJoinOfferEmail } = await import("./email-helpers");
  const results: Array<{ userId: string; email: string; offerCode?: string; success: boolean; error?: string }> = [];
  let sentCount = 0;
  let failedCount = 0;

  for (const uid of input.userIds) {
    try {
      const profRes = await dbQuery(
        `SELECT p.id, p.email, p.full_name,
                TIMESTAMPDIFF(HOUR, p.created_at, NOW()) AS account_age_hours,
                (SELECT COUNT(*) FROM public.applications a WHERE a.user_id = p.id) AS app_count
         FROM public.profiles p WHERE p.id = ? LIMIT 1`,
        [uid]
      );
      if (profRes.rows.length === 0) {
        results.push({ userId: uid, email: "", success: false, error: "Profile not found" });
        failedCount++;
        continue;
      }

      const prof = profRes.rows[0];
      const minAgeHours = Math.max(0, Number(settings.min_account_age_days || 0) * 24);
      if (Number(prof.account_age_hours || 0) < minAgeHours) {
        results.push({
          userId: uid,
          email: prof.email || "",
          success: false,
          error: `Excluded: Account is newer than ${settings.min_account_age_days} day(s). Offer is only for older accounts.`,
        });
        failedCount++;
        continue;
      }
      if (Number(prof.app_count || 0) > 0) {
        results.push({ userId: uid, email: prof.email || "", success: false, error: "Student has already joined an internship" });
        failedCount++;
        continue;
      }

      const email = String(prof.email || "").trim();
      if (!email) {
        results.push({ userId: uid, email: "", success: false, error: "Student email missing" });
        failedCount++;
        continue;
      }

      const existingRes = await dbQuery(
        "SELECT * FROM account_join_offers WHERE user_id = ? LIMIT 1",
        [uid]
      );

      let offerCode: string;
      let offerId: string;
      if (existingRes.rows.length > 0) {
        const existing = existingRes.rows[0] as AccountJoinOfferRow;
        if (existing.status === "redeemed" || existing.status === "applied") {
          results.push({ userId: uid, email, offerCode: existing.offer_code, success: false, error: "Offer already applied or redeemed" });
          failedCount++;
          continue;
        }
        offerId = existing.id;
        offerCode = existing.offer_code;
        await dbQuery(
          `UPDATE account_join_offers
           SET discount_pct = ?, status = 'active', expires_at = ?, updated_at = NOW()
           WHERE id = ?`,
          [pct, expiresMysql, offerId]
        );
      } else {
        offerId = crypto.randomUUID();
        offerCode = generatePersonalJoinCode(pct);
        await dbQuery(
          `INSERT INTO account_join_offers
           (id, user_id, email, full_name, offer_code, discount_pct, status, email_status, expires_at, created_by)
           VALUES (?, ?, ?, ?, ?, ?, 'active', 'pending', ?, ?)`,
          [offerId, uid, email, prof.full_name || "Student", offerCode, pct, expiresMysql, input.adminId]
        );
      }

      await createOfferNotification({
        userId: uid,
        offerCode,
        discountPct: pct,
        expiresAt: expiresDate.toISOString(),
      });

      const emailRes = await sendAccountJoinOfferEmail({
        to: email,
        studentName: prof.full_name || email.split("@")[0] || "Student",
        studentId: uid,
        offerCode,
        discountPct: pct,
        expiresAt: expiresDate.toISOString(),
        customSubject: input.customSubject || settings.email_subject,
        customMessage: input.customMessage || settings.email_message,
      });

      await dbQuery(
        `UPDATE account_join_offers
         SET email_status = ?, email_error = ?, email_sent_at = ?
         WHERE id = ?`,
        [
          emailRes.success ? "sent" : "failed",
          emailRes.success ? null : emailRes.error || "Email dispatch failed",
          emailRes.success ? toMysqlDate(new Date()) : null,
          offerId,
        ]
      );

      if (emailRes.success) {
        sentCount++;
        results.push({ userId: uid, email, offerCode, success: true });
      } else {
        failedCount++;
        results.push({ userId: uid, email, offerCode, success: false, error: emailRes.error || "Email failed" });
      }
    } catch (err: any) {
      failedCount++;
      results.push({ userId: uid, email: "", success: false, error: err?.message || "Unexpected error" });
    }
  }

  return {
    success: sentCount > 0,
    sentCount,
    failedCount,
    results,
  };
}
