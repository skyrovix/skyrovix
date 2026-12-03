import { dbQuery } from "./db.server";

let earnLearnExtendedMigrated = false;
let earnLearnMigratePromise: Promise<void> | null = null;

async function ensureCol(table: string, col: string, def: string) {
  try {
    const res = await dbQuery<{ COLUMN_NAME: string }>(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      [table, col]
    );
    if (!res.rows || res.rows.length === 0) {
      await dbQuery(`ALTER TABLE \`${table}\` ADD COLUMN \`${col}\` ${def}`);
    }
  } catch {
    // Non-fatal if column already exists concurrently
  }
}

async function ensureIndex(table: string, indexName: string, ddl: string) {
  try {
    const res = await dbQuery<{ INDEX_NAME: string }>(
      `SELECT INDEX_NAME FROM INFORMATION_SCHEMA.STATISTICS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`,
      [table, indexName]
    );
    if (!res.rows || res.rows.length === 0) {
      await dbQuery(`ALTER TABLE \`${table}\` ADD ${ddl}`);
    }
  } catch {
    // Ignore duplicate index errors
  }
}

/**
 * Ensures all additive Phase 2 Earn & Learn tables and columns exist idempotently
 * in `skyrovix_main_db` without ever touching/resetting production data.
 */
export async function ensureEarnLearnUnifiedSchema(): Promise<void> {
  if (earnLearnExtendedMigrated) return;
  if (earnLearnMigratePromise) return earnLearnMigratePromise;

  earnLearnMigratePromise = (async () => {
    try {
      await Promise.all([
        ensureCol("earn_learn_settings", "attribution_window_days", "INT NOT NULL DEFAULT 30"),
        ensureCol("earn_learn_settings", "voucher_expiry_days", "INT NOT NULL DEFAULT 90"),
        ensureCol("earn_learn_settings", "leaderboard_policy", "VARCHAR(40) NOT NULL DEFAULT 'verified_only'"),
        ensureCol("earn_learn_settings", "badge_thresholds_json", "JSON NULL"),

        ensureCol("referrals", "normalized_phone", "VARCHAR(32) NULL"),
        ensureCol("referrals", "attribution_token", "VARCHAR(96) NULL"),
        ensureCol("referrals", "landing_url", "VARCHAR(500) NULL"),
        ensureCol("referrals", "attributed_at", "DATETIME NULL"),
        ensureCol("referrals", "expires_at", "DATETIME NULL"),
        ensureCol("referrals", "admin_notes", "TEXT NULL"),

        ensureCol("points_transactions", "source_platform", "VARCHAR(32) NOT NULL DEFAULT 'internship'"),
        ensureCol("points_transactions", "reversed_tx_id", "VARCHAR(36) NULL"),

        ensureCol("rewards", "discount_type", "VARCHAR(24) NOT NULL DEFAULT 'percentage'"),
        ensureCol("rewards", "discount_amount", "DECIMAL(10,2) NOT NULL DEFAULT 0.00"),
        ensureCol("rewards", "min_purchase_amount", "DECIMAL(10,2) NOT NULL DEFAULT 0.00"),
        ensureCol("rewards", "eligible_platform", "VARCHAR(24) NOT NULL DEFAULT 'both'"),
        ensureCol("rewards", "eligible_target", "VARCHAR(40) NOT NULL DEFAULT 'all'"),
        ensureCol("rewards", "validity_days", "INT NOT NULL DEFAULT 90"),
      ]);

      await dbQuery(`
        CREATE TABLE IF NOT EXISTS referral_clicks (
          id VARCHAR(36) NOT NULL PRIMARY KEY,
          attribution_token VARCHAR(96) NOT NULL UNIQUE,
          referral_code VARCHAR(40) NOT NULL,
          campaign_slug VARCHAR(80) NULL,
          source_platform VARCHAR(32) NOT NULL DEFAULT 'direct',
          landing_url VARCHAR(500) NULL,
          ip_hash VARCHAR(100) NULL,
          user_agent_hint VARCHAR(180) NULL,
          expires_at DATETIME NOT NULL,
          consumed_by_user_id VARCHAR(36) NULL,
          consumed_at DATETIME NULL,
          created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_rclick_code (referral_code),
          INDEX idx_rclick_expires (expires_at),
          INDEX idx_rclick_ip (ip_hash, referral_code, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      await dbQuery(`
        CREATE TABLE IF NOT EXISTS reward_vouchers (
          id VARCHAR(36) NOT NULL PRIMARY KEY,
          voucher_code VARCHAR(40) NOT NULL UNIQUE,
          user_id VARCHAR(36) NOT NULL,
          reward_id VARCHAR(36) NULL,
          claim_id VARCHAR(36) NULL,
          title VARCHAR(180) NOT NULL,
          discount_type VARCHAR(24) NOT NULL DEFAULT 'percentage',
          discount_value DECIMAL(10,2) NOT NULL DEFAULT 0.00,
          min_purchase_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
          eligible_platform VARCHAR(24) NOT NULL DEFAULT 'both',
          eligible_target VARCHAR(40) NOT NULL DEFAULT 'all',
          max_uses INT NOT NULL DEFAULT 1,
          uses_count INT NOT NULL DEFAULT 0,
          status VARCHAR(24) NOT NULL DEFAULT 'active',
          expires_at DATETIME NULL,
          reserved_at DATETIME NULL,
          reserved_order_id VARCHAR(128) NULL,
          used_at DATETIME NULL,
          used_order_id VARCHAR(128) NULL,
          used_platform VARCHAR(24) NULL,
          revoked_by VARCHAR(64) NULL,
          revoked_reason TEXT NULL,
          revoked_at DATETIME NULL,
          created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_rv_user (user_id, status),
          INDEX idx_rv_status (status, expires_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      await dbQuery(`
        CREATE TABLE IF NOT EXISTS social_milestones (
          id VARCHAR(36) NOT NULL PRIMARY KEY,
          user_id VARCHAR(36) NOT NULL,
          campaign_id VARCHAR(36) NOT NULL,
          platform VARCHAR(24) NOT NULL,
          milestone_joins INT NOT NULL,
          points_awarded INT NOT NULL,
          reference_key VARCHAR(120) NOT NULL UNIQUE,
          awarded_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
          UNIQUE KEY uq_campaign_milestone (campaign_id, milestone_joins),
          INDEX idx_sm_user (user_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      await dbQuery(`
        CREATE TABLE IF NOT EXISTS achievement_badges (
          badge_key VARCHAR(50) NOT NULL PRIMARY KEY,
          title VARCHAR(120) NOT NULL,
          description VARCHAR(255) NOT NULL,
          metric_type VARCHAR(40) NOT NULL,
          threshold_value INT NOT NULL DEFAULT 1,
          icon_name VARCHAR(40) NOT NULL DEFAULT 'Award',
          display_order INT NOT NULL DEFAULT 1,
          is_active TINYINT(1) NOT NULL DEFAULT 1,
          created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      await dbQuery(`
        CREATE TABLE IF NOT EXISTS student_achievements (
          id VARCHAR(36) NOT NULL PRIMARY KEY,
          user_id VARCHAR(36) NOT NULL,
          badge_key VARCHAR(50) NOT NULL,
          progress_current INT NOT NULL DEFAULT 0,
          progress_target INT NOT NULL DEFAULT 1,
          unlocked_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
          UNIQUE KEY uq_student_badge (user_id, badge_key),
          INDEX idx_sa_user (user_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      await Promise.all([
        ensureIndex("referrals", "idx_ref_norm_phone", "INDEX idx_ref_norm_phone (normalized_phone)"),
        ensureIndex("referrals", "idx_ref_app_id", "INDEX idx_ref_app_id (application_id)"),
      ]);

      await dbQuery(`
        INSERT IGNORE INTO achievement_badges (badge_key, title, description, metric_type, threshold_value, icon_name, display_order) VALUES
          ('First Referral', 'First Referral', 'Completed 1 verified referral conversion', 'referrals', 1, 'Users', 1),
          ('5 Referrals Completed', '5 Referrals', 'Reached 5 verified referrals', 'referrals', 5, 'Flame', 2),
          ('10 Referrals Completed', '10 Referrals', 'Reached 10 verified referrals', 'referrals', 10, 'Zap', 3),
          ('25 Referrals Completed', '25 Referrals', 'Master referrer with 25+ verified conversions', 'referrals', 25, 'Crown', 4),
          ('Social Promoter', 'Social Promoter', 'Approved LinkedIn or Instagram promotional post', 'social_approved', 1, 'Share2', 5),
          ('Top Referrer', 'Top Referrer', 'Accumulated 500+ total earned Earn & Learn points', 'total_points', 500, 'Trophy', 6),
          ('Skyrovix Ambassador', 'Skyrovix Ambassador', 'Reached 10+ verified referrals and 500+ total points', 'ambassador', 10, 'Award', 7)
      `);

      // Backfill existing wallets & vouchers safely
      await dbQuery(`
        INSERT IGNORE INTO points_wallets (id, user_id, total_earned, available_points, pending_points, redeemed_points)
        SELECT UUID(), u.id, 0, 0, 0, 0
        FROM users u
        LEFT JOIN points_wallets w ON w.user_id = u.id
        WHERE w.id IS NULL
      `);

      await dbQuery(`
        INSERT IGNORE INTO reward_vouchers (
          id, voucher_code, user_id, reward_id, claim_id, title,
          discount_type, discount_value, eligible_platform, eligible_target,
          max_uses, uses_count, status, expires_at, created_at
        )
        SELECT
          UUID(),
          rc.generated_coupon_code,
          rc.user_id,
          rc.reward_id,
          rc.id,
          rc.reward_title,
          COALESCE(rw.discount_type, CASE WHEN COALESCE(rw.discount_pct, 50) >= 100 THEN 'free' ELSE 'percentage' END),
          COALESCE(rw.discount_pct, 50),
          COALESCE(rw.eligible_platform, 'both'),
          COALESCE(rw.eligible_target, 'all'),
          1,
          0,
          CASE WHEN rc.status = 'rejected' THEN 'revoked' ELSE 'active' END,
          DATE_ADD(COALESCE(rc.created_at, NOW()), INTERVAL 90 DAY),
          COALESCE(rc.created_at, NOW())
        FROM reward_claims rc
        LEFT JOIN rewards rw ON rw.id = rc.reward_id
        WHERE rc.generated_coupon_code IS NOT NULL AND TRIM(rc.generated_coupon_code) != ''
      `);

      // Enforce 1000-point minimum claim default unless explicitly overridden by an admin
      await dbQuery(
        `ALTER TABLE earn_learn_settings MODIFY COLUMN min_claim_points INT NOT NULL DEFAULT 1000`
      ).catch(() => {});
      await dbQuery(
        `UPDATE earn_learn_settings
         SET min_claim_points = 1000
         WHERE id = 'default' AND min_claim_points = 50 AND (updated_by IS NULL OR updated_by = '')`
      ).catch(() => {});

      earnLearnExtendedMigrated = true;
    } catch (err: any) {
      console.warn("[earn-learn-schema] Non-fatal migration warning:", err?.message);
    } finally {
      earnLearnMigratePromise = null;
    }
  })();

  return earnLearnMigratePromise;
}
