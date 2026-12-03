import mysql from "mysql2/promise";
import { loadEnv } from "./env.server";

declare global {
  var __skyrovix_mysql_pool: mysql.Pool | undefined;
  var __skyrovix_active_port: number | undefined;
  var __skyrovix_schema_migrated: boolean | undefined;
}

export function getDbPool(): mysql.Pool {
  if (!globalThis.__skyrovix_mysql_pool) {
    loadEnv();
    const host = process.env.MYSQL_HOST || process.env.DB_HOST || "127.0.0.1";
    const defaultPort = Number(process.env.MYSQL_PORT || process.env.DB_PORT || 3307);
    const port = globalThis.__skyrovix_active_port || defaultPort;
    const user = process.env.MYSQL_USER || process.env.DB_USER || "root";
    const password = process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || "";
    const database = process.env.MYSQL_DATABASE || process.env.DB_NAME || "skyrovix_main_db";

    if (database === "skyrovix") {
      throw new Error(
        "CRITICAL DATABASE SAFETY VIOLATION: Connecting to the 'skyrovix' internship database is strictly prohibited. The main application must use 'skyrovix_main_db'."
      );
    }

    globalThis.__skyrovix_mysql_pool = mysql.createPool({
      host,
      port,
      user,
      password,
      database,
      waitForConnections: true,
      connectionLimit: 10,
      maxIdle: 5,
      idleTimeout: 15000,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
      decimalNumbers: true,
      dateStrings: true,
      multipleStatements: false,
    });

    console.log(`[Database Pool] Initialized MySQL pool for ${user}@${host}:${port}/${database} (connectionLimit: 10)`);
  }

  return globalThis.__skyrovix_mysql_pool;
}

function trySwitchLocalPort(err: any): boolean {
  const host = process.env.MYSQL_HOST || process.env.DB_HOST || "127.0.0.1";
  const isLocal = host === "127.0.0.1" || host === "localhost";
  if (err && err.code === "ECONNREFUSED" && isLocal) {
    const configuredPort = Number(process.env.MYSQL_PORT || process.env.DB_PORT || 3307);
    const currentPort = globalThis.__skyrovix_active_port || configuredPort;
    const altPort = currentPort === 3306 ? 3307 : 3306;
    if (globalThis.__skyrovix_active_port !== altPort) {
      console.warn(`[db.server] Port ${currentPort} refused. Trying alternate local MySQL port ${altPort}...`);
      globalThis.__skyrovix_active_port = altPort;
      if (globalThis.__skyrovix_mysql_pool) {
        try {
          globalThis.__skyrovix_mysql_pool.end().catch(() => {});
        } catch {
          // ignore
        }
      }
      globalThis.__skyrovix_mysql_pool = undefined;
      return true;
    }
  }
  return false;
}

export interface QueryResult<T = any> {
  rows: T[];
  rowCount: number;
}

/**
 * Automatically adapts PostgreSQL queries (legacy) to valid MySQL syntax:
 * 1. Strips "public." and "auth." schema prefixes
 * 2. Replaces ILIKE with LIKE (MySQL is case-insensitive by default)
 * 3. Maps PostgreSQL positional parameters ($1, $2, ...) to MySQL (?) placeholders and aligns parameter values
 */
export function prepareMysqlQueryAndParams(
  sql: string,
  params?: any[]
): { sql: string; params: any[] | undefined } {
  let adaptedSql = sql
    .replace(/\b(?:public|auth)\./gi, "")
    .replace(/\bILIKE\b/gi, "LIKE")
    .replace(/::[a-zA-Z0-9_]+(?:\([^)]*\))?/g, "")
    .replace(/\bON\s+CONFLICT\s*(?:\([^)]*\))?\s*DO\s+NOTHING\b/gi, "ON DUPLICATE KEY UPDATE id=id")
    .replace(/\bON\s+CONFLICT\s*\([^)]*\)\s*DO\s+UPDATE\s+SET\b/gi, "ON DUPLICATE KEY UPDATE")
    .replace(/\bEXCLUDED\.(\w+)/gi, "VALUES($1)")
    .replace(/\bRETURNING\s+[*a-zA-Z0-9_,\s]+$/i, "");

  if (!params || !Array.isArray(params) || params.length === 0) {
    adaptedSql = adaptedSql.replace(/\$(\d+)/g, "?");
    return { sql: adaptedSql, params: undefined };
  }

  const hasDollarPlaceholders = /\$(\d+)/.test(adaptedSql);
  if (hasDollarPlaceholders) {
    const reorderedParams: any[] = [];
    adaptedSql = adaptedSql.replace(/\$(\d+)/g, (_match, digits) => {
      const idx = parseInt(digits, 10) - 1;
      const val = params[idx];
      reorderedParams.push(val !== undefined ? val : null);
      return "?";
    });
    return { sql: adaptedSql, params: sanitizeParamsForMysql(reorderedParams) };
  }

  return { sql: adaptedSql, params: sanitizeParamsForMysql(params) };
}

export function adaptSqlForMysql(sql: string): string {
  return prepareMysqlQueryAndParams(sql).sql;
}

async function ensureSchemaMigrated(pool: mysql.Pool) {
  if (globalThis.__skyrovix_schema_migrated) return;
  try {
    const ensureCol = async (tbl: string, col: string, def: string) => {
      try {
        const [rows]: any = await pool.query(
          `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
          [tbl, col]
        );
        if (!rows || rows.length === 0) {
          await pool.query(`ALTER TABLE \`${tbl}\` ADD COLUMN \`${col}\` ${def}`);
        }
      } catch {
        // Safe to ignore if table does not exist yet
      }
    };

    // Ensure applications schema contains all critical columns
    await ensureCol("applications", "total_tasks", "INT DEFAULT 5");
    await ensureCol("applications", "application_fee_required", "TINYINT(1) DEFAULT 0");
    await ensureCol("applications", "application_fee_status", "VARCHAR(50) DEFAULT 'not_required'");
    await ensureCol("applications", "plan_type", "VARCHAR(50) NOT NULL DEFAULT 'standard'");
    await ensureCol("applications", "plan_fee", "DECIMAL(10,2) NOT NULL DEFAULT 0.00");
    await ensureCol("applications", "plan_payment_status", "VARCHAR(50) NOT NULL DEFAULT 'pending'");
    await ensureCol("applications", "plan_paid_at", "DATETIME NULL");
    await ensureCol("applications", "agreed_fee", "DECIMAL(10,2) NOT NULL DEFAULT 0.00");
    await ensureCol("applications", "discount_amount", "DECIMAL(10,2) NOT NULL DEFAULT 0.00");
    await ensureCol("applications", "plan_payment_method", "VARCHAR(50) NULL");
    await ensureCol("applications", "plan_payment_id", "VARCHAR(150) NULL");
    await ensureCol("applications", "plan_admin_notes", "TEXT NULL");
    await ensureCol("applications", "all_tasks_verified", "TINYINT(1) DEFAULT 0");
    await ensureCol("applications", "certificate_payment_unlocked", "TINYINT(1) DEFAULT 0");
    await ensureCol("applications", "certificate_payment_status", "VARCHAR(50) DEFAULT 'pending'");
    await ensureCol("applications", "verification_offer_sent_at", "DATETIME NULL");
    await ensureCol("applications", "verification_offer_coupon", "VARCHAR(100) NULL");
    await ensureCol("student_kits", "is_free_for_standard", "TINYINT(1) NOT NULL DEFAULT 0");

    const tablesToCheck = [
      "payments",
      "submissions",
      "certificates",
      "coupon_redemptions",
      "fee_settings",
      "course_certificates",
      "project_certificates",
      "project_awards",
      "quiz_attempts",
      "lesson_progress",
      "leaderboard",
      "tasks",
      "student_performance_evaluations",
      "internship_documents",
      "internship_document_requests",
      "document_approval_history",
    ];

    for (const tbl of tablesToCheck) {
      await ensureCol(tbl, "created_at", "TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP");
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS fee_audit_logs (
        id VARCHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
        admin_id VARCHAR(36) NULL,
        action VARCHAR(100) NOT NULL,
        entity_type VARCHAR(50) NOT NULL,
        entity_id VARCHAR(255) NULL,
        old_value JSON NULL,
        new_value JSON NULL,
        ip_address VARCHAR(100) NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await ensureCol("fee_audit_logs", "ip_address", "VARCHAR(100) NULL");
    await ensureCol("fee_audit_logs", "created_at", "TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP");

    try {
      await pool.query(`ALTER TABLE \`fee_audit_logs\` MODIFY COLUMN \`id\` VARCHAR(36) NOT NULL DEFAULT (UUID())`);
    } catch {
      // Safe to ignore if already default or not supported
    }

    // Advanced Internship Document Generation System tables
    await pool.query(`
      CREATE TABLE IF NOT EXISTS student_performance_evaluations (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        application_id VARCHAR(36) NOT NULL UNIQUE,
        user_id VARCHAR(36) NULL,
        is_high_performer TINYINT(1) NOT NULL DEFAULT 0,
        code_quality INT NOT NULL DEFAULT 9,
        technical_skills INT NOT NULL DEFAULT 9,
        problem_solving INT NOT NULL DEFAULT 9,
        teamwork INT NOT NULL DEFAULT 9,
        project_performance INT NOT NULL DEFAULT 9,
        final_rating VARCHAR(50) NOT NULL DEFAULT 'A+ (Outstanding)',
        mentor_remarks TEXT NULL,
        evaluated_by VARCHAR(100) NULL,
        evaluated_at DATETIME NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_perf_app (application_id)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS internship_documents (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        document_id VARCHAR(100) NOT NULL UNIQUE,
        application_id VARCHAR(36) NOT NULL,
        user_id VARCHAR(36) NULL,
        document_type VARCHAR(50) NOT NULL,
        title VARCHAR(255) NOT NULL,
        student_name VARCHAR(255) NOT NULL,
        domain VARCHAR(100) NOT NULL,
        plan_type VARCHAR(50) NOT NULL DEFAULT 'standard',
        issue_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        status VARCHAR(50) NOT NULL DEFAULT 'issued',
        verification_hash VARCHAR(255) NOT NULL,
        metadata JSON NULL,
        created_by VARCHAR(100) NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_doc_app (application_id),
        INDEX idx_doc_type (document_type),
        INDEX idx_doc_id (document_id),
        UNIQUE KEY uq_app_doc_type (application_id, document_type)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS internship_document_requests (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        application_id VARCHAR(36) NOT NULL,
        user_id VARCHAR(36) NULL,
        document_type VARCHAR(50) NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'pending',
        student_note TEXT NULL,
        admin_note TEXT NULL,
        reviewed_by VARCHAR(100) NULL,
        reviewed_at DATETIME NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_req_app_doc (application_id, document_type),
        INDEX idx_req_app (application_id),
        INDEX idx_req_status (status)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS document_approval_history (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        application_id VARCHAR(36) NOT NULL,
        document_id VARCHAR(100) NULL,
        document_type VARCHAR(50) NOT NULL,
        action VARCHAR(50) NOT NULL,
        actor_email VARCHAR(255) NULL,
        remarks TEXT NULL,
        metadata JSON NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_hist_app (application_id)
      )
    `);

    // Student Kits Catalog & Downloads Management
    await pool.query(`
      CREATE TABLE IF NOT EXISTS student_kits (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT NULL,
        pdf_url VARCHAR(500) NOT NULL,
        cover_image_url VARCHAR(500) NULL,
        price DECIMAL(10,2) NOT NULL DEFAULT 20.00,
        is_free_for_standard TINYINT(1) NOT NULL DEFAULT 0,
        is_free_for_premium TINYINT(1) NOT NULL DEFAULT 1,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        domain VARCHAR(100) NULL DEFAULT 'all',
        edition VARCHAR(50) NULL DEFAULT 'Edition 1.0',
        downloads_count INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS student_kit_purchases (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        kit_id VARCHAR(36) NOT NULL,
        application_id VARCHAR(36) NULL,
        user_id VARCHAR(36) NULL,
        student_email VARCHAR(255) NULL,
        student_name VARCHAR(255) NULL,
        plan_type VARCHAR(50) NOT NULL DEFAULT 'standard',
        amount_paid DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        payment_id VARCHAR(255) NULL,
        unlocked_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_kit_app (application_id),
        INDEX idx_kit_user (user_id),
        INDEX idx_kit_id (kit_id)
      )
    `);

    // Ensure default Web Development Student Kit is seeded if empty
    try {
      const [existingKits]: any = await pool.query("SELECT COUNT(*) AS count FROM student_kits");
      const count = Number(existingKits?.[0]?.count || 0);
      if (count === 0) {
        await pool.query(
          `INSERT INTO student_kits (id, title, description, pdf_url, cover_image_url, price, is_free_for_premium, is_active, domain, edition)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            "sk-kit-webdev-10",
            "Web Development Student Kit",
            "From complete beginner to job-ready full stack developer. Complete learning resources, roadmap, cheat sheets, code templates & development tools.",
            "/SKYROVIX_Complete_Web_Development_Student_Kit.pdf",
            "/student-kit-cover.jpg",
            20.00,
            1,
            1,
            "all",
            "Edition 1.0",
          ]
        );
      }
    } catch {
      // safe fallback
    }

    // ─── Earn & Learn: Referral, Social Promotion, Points, Rewards & Campaign System ───
    await ensureCol("applications", "referral_code_used", "VARCHAR(50) NULL");
    await ensureCol("applications", "referral_id", "VARCHAR(36) NULL");
    await ensureCol("applications", "referral_discount_pct", "DECIMAL(5,2) NOT NULL DEFAULT 0.00");
    await ensureCol("enrollments", "coupon_code", "VARCHAR(60) NULL");
    await ensureCol("enrollments", "discount_amount", "DECIMAL(10,2) NOT NULL DEFAULT 0.00");
    await ensureCol("enrollments", "amount_paid", "DECIMAL(10,2) NOT NULL DEFAULT 0.00");

    await pool.query(`
      CREATE TABLE IF NOT EXISTS earn_learn_settings (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        referral_points_reward INT NOT NULL DEFAULT 50,
        bonus_referral_points INT NOT NULL DEFAULT 0,
        new_student_discount_pct DECIMAL(5,2) NOT NULL DEFAULT 10.00,
        high_point_threshold INT NOT NULL DEFAULT 250,
        high_point_discount_pct DECIMAL(5,2) NOT NULL DEFAULT 50.00,
        high_point_offer_valid_days INT NOT NULL DEFAULT 30,
        high_point_max_redemptions INT NOT NULL DEFAULT 10,
        linkedin_post_reward_points INT NOT NULL DEFAULT 50,
        instagram_post_reward_points INT NOT NULL DEFAULT 50,
        acquisition_milestone_50_points INT NOT NULL DEFAULT 250,
        acquisition_milestone_100_points INT NOT NULL DEFAULT 600,
        min_claim_points INT NOT NULL DEFAULT 1000,
        qualifying_action VARCHAR(50) NOT NULL DEFAULT 'application_approved',
        updated_by VARCHAR(100) NULL,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS referral_codes (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL,
        code VARCHAR(40) NOT NULL UNIQUE,
        code_type VARCHAR(30) NOT NULL DEFAULT 'standard',
        clicks_count INT NOT NULL DEFAULT 0,
        registrations_count INT NOT NULL DEFAULT 0,
        successful_referrals INT NOT NULL DEFAULT 0,
        max_uses INT NOT NULL DEFAULT 0,
        uses_count INT NOT NULL DEFAULT 0,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        expires_at DATETIME NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_refcode_user (user_id, code_type)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS referrals (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        referrer_user_id VARCHAR(36) NOT NULL,
        referred_user_id VARCHAR(36) NULL UNIQUE,
        referral_code VARCHAR(40) NOT NULL,
        code_type VARCHAR(30) NOT NULL DEFAULT 'standard',
        source_platform VARCHAR(30) NOT NULL DEFAULT 'direct',
        campaign_slug VARCHAR(80) NULL,
        tracking_token VARCHAR(80) NULL UNIQUE,
        referred_email VARCHAR(255) NULL,
        referred_name VARCHAR(255) NULL,
        privacy_masked TINYINT(1) NOT NULL DEFAULT 0,
        application_id VARCHAR(36) NULL,
        applied_program VARCHAR(150) NULL,
        status VARCHAR(40) NOT NULL DEFAULT 'link_clicked',
        progress_step TINYINT NOT NULL DEFAULT 1,
        points_awarded INT NOT NULL DEFAULT 0,
        pending_points INT NOT NULL DEFAULT 50,
        discount_pct_applied DECIMAL(5,2) NOT NULL DEFAULT 0.00,
        discount_amount_saved DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        is_suspicious TINYINT(1) NOT NULL DEFAULT 0,
        suspicious_reason TEXT NULL,
        ip_hash VARCHAR(100) NULL,
        device_hint VARCHAR(150) NULL,
        verified_by VARCHAR(100) NULL,
        verified_at DATETIME NULL,
        credited_at DATETIME NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_ref_referrer (referrer_user_id),
        INDEX idx_ref_status (status),
        INDEX idx_ref_campaign (campaign_slug)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS referral_events (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        referral_id VARCHAR(36) NOT NULL,
        event_step TINYINT NOT NULL,
        event_name VARCHAR(60) NOT NULL,
        actor_id VARCHAR(36) NULL,
        notes TEXT NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_ref_evt (referral_id)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS points_wallets (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL UNIQUE,
        total_earned INT NOT NULL DEFAULT 0,
        available_points INT NOT NULL DEFAULT 0,
        pending_points INT NOT NULL DEFAULT 0,
        redeemed_points INT NOT NULL DEFAULT 0,
        expired_points INT NOT NULL DEFAULT 0,
        high_point_50_eligible TINYINT(1) NOT NULL DEFAULT 0,
        high_point_unlocked_at DATETIME NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS points_transactions (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL,
        tx_type VARCHAR(30) NOT NULL,
        source_type VARCHAR(50) NOT NULL,
        reference_key VARCHAR(150) NULL UNIQUE,
        points INT NOT NULL,
        description VARCHAR(255) NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'completed',
        created_by VARCHAR(36) NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_ptx_user (user_id),
        INDEX idx_ptx_type (tx_type)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS social_promotions (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL,
        platform VARCHAR(20) NOT NULL,
        post_url VARCHAR(500) NULL,
        normalized_url VARCHAR(500) NULL,
        screenshot_url VARCHAR(500) NULL,
        tracking_link VARCHAR(300) NULL,
        caption_notes TEXT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'pending',
        points_awarded INT NOT NULL DEFAULT 0,
        rejection_reason TEXT NULL,
        verified_by VARCHAR(100) NULL,
        verified_at DATETIME NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_soc_user (user_id, platform),
        INDEX idx_soc_url (normalized_url(255)),
        INDEX idx_soc_status (status)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS social_campaigns (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL,
        platform VARCHAR(20) NOT NULL,
        tracking_slug VARCHAR(80) NOT NULL UNIQUE,
        tracking_url VARCHAR(300) NOT NULL,
        clicks_count INT NOT NULL DEFAULT 0,
        registrations_count INT NOT NULL DEFAULT 0,
        pending_joins INT NOT NULL DEFAULT 0,
        verified_joins INT NOT NULL DEFAULT 0,
        milestone_50_claimed TINYINT(1) NOT NULL DEFAULT 0,
        milestone_100_claimed TINYINT(1) NOT NULL DEFAULT 0,
        points_earned INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_soc_camp_user_plat (user_id, platform)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS rewards (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        title VARCHAR(160) NOT NULL,
        category VARCHAR(50) NOT NULL DEFAULT 'coupon',
        description TEXT NOT NULL,
        points_required INT NOT NULL DEFAULT 50,
        discount_pct DECIMAL(5,2) NOT NULL DEFAULT 100.00,
        stock_count INT NOT NULL DEFAULT -1,
        claimed_count INT NOT NULL DEFAULT 0,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        image_badge VARCHAR(60) NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS reward_claims (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL,
        reward_id VARCHAR(36) NULL,
        reward_title VARCHAR(160) NOT NULL,
        claim_type VARCHAR(40) NOT NULL DEFAULT 'store_redemption',
        points_spent INT NOT NULL,
        generated_coupon_code VARCHAR(60) NULL UNIQUE,
        status VARCHAR(30) NOT NULL DEFAULT 'pending',
        student_note TEXT NULL,
        admin_note TEXT NULL,
        reviewed_by VARCHAR(100) NULL,
        reviewed_at DATETIME NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_rclaim_user (user_id),
        INDEX idx_rclaim_status (status)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS discount_campaigns (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        tier_level VARCHAR(50) NOT NULL,
        discount_pct DECIMAL(5,2) NOT NULL,
        required_points INT NOT NULL DEFAULT 0,
        required_referrals INT NOT NULL DEFAULT 0,
        applies_to VARCHAR(40) NOT NULL DEFAULT 'both',
        eligible_domains JSON NULL,
        eligible_courses JSON NULL,
        max_redemptions_per_user INT NOT NULL DEFAULT 1,
        expires_at DATETIME NULL,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS leaderboard_records (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL UNIQUE,
        student_name VARCHAR(255) NOT NULL,
        total_points INT NOT NULL DEFAULT 0,
        successful_referrals INT NOT NULL DEFAULT 0,
        monthly_points INT NOT NULL DEFAULT 0,
        monthly_referrals INT NOT NULL DEFAULT 0,
        month_key VARCHAR(10) NOT NULL,
        badges JSON NULL,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_lb_alltime (total_points DESC, successful_referrals DESC),
        INDEX idx_lb_monthly (month_key, monthly_points DESC)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS earn_learn_audit_logs (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        actor_id VARCHAR(36) NULL,
        action VARCHAR(80) NOT NULL,
        entity_type VARCHAR(50) NOT NULL,
        entity_id VARCHAR(80) NULL,
        details JSON NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_el_audit_created (created_at)
      )
    `);

    // Seed default Earn & Learn config, Rewards Store items, and Discount Tiers idempotently
    try {
      await pool.query(
        `INSERT IGNORE INTO earn_learn_settings (id) VALUES ('default')`
      );

      const [rCount]: any = await pool.query("SELECT COUNT(*) AS count FROM rewards");
      if (Number(rCount?.[0]?.count || 0) === 0) {
        const defaultRewards = [
          ["rwd-cert-50", "50% Off Verified Certificate Coupon", "coupon", "Redeem 50 points for a 50% discount coupon usable on any internship certificate checkout.", 50, 50.00, -1, "Popular"],
          ["rwd-free-intern", "Free 1-Month Standard Internship Pass", "internship", "Unlock a 100% free 1-Month Standard internship certificate waiver coupon.", 150, 100.00, -1, "Best Value"],
          ["rwd-free-course", "Free Technical Course Pass", "course", "Unlock complimentary access + verified certificate for any paid technical course.", 120, 100.00, -1, "Course Pass"],
          ["rwd-learning-pack", "Premium Learning & Interview Prep Vault", "material", "Exclusive interview kits, system design cheat sheets, and portfolio templates.", 80, 100.00, -1, "Study Pack"],
          ["rwd-prem-upgrade", "50% Off Full Stack / Mobile Premium Upgrade", "special", "Save 50% on 3-Month or 6-Month Premium Intensive internship upgrade.", 200, 50.00, -1, "VIP Offer"],
        ];
        for (const r of defaultRewards) {
          await pool.query(
            `INSERT INTO rewards (id, title, category, description, points_required, discount_pct, stock_count, image_badge, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
            r
          );
        }
      }

      const [dcCount]: any = await pool.query("SELECT COUNT(*) AS count FROM discount_campaigns");
      if (Number(dcCount?.[0]?.count || 0) === 0) {
        const tiers = [
          ["tier-entry", "Entry Referrer Perk", "Entry Level", 5.00, 50, 1, "both", 3],
          ["tier-bronze", "Bronze Achiever Discount", "Bronze", 10.00, 100, 2, "both", 3],
          ["tier-silver", "Silver Campus Advocate", "Silver", 20.00, 200, 4, "both", 2],
          ["tier-gold", "Gold Skyrovix Mentor", "Gold", 30.00, 350, 7, "both", 2],
          ["tier-platinum", "Platinum Ambassador", "Platinum", 40.00, 500, 10, "both", 2],
          ["tier-elite", "Elite 50% Unlock Tier", "Elite", 50.00, 750, 15, "both", 1],
        ];
        for (const t of tiers) {
          await pool.query(
            `INSERT INTO discount_campaigns (id, name, tier_level, discount_pct, required_points, required_referrals, applies_to, max_redemptions_per_user, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
            t
          );
        }
      }
    } catch (seedErr: any) {
      console.warn("[db.server] Earn & Learn seed note:", seedErr?.message);
    }

    globalThis.__skyrovix_schema_migrated = true;
    import("./projects-schema.server")
      .then((m) => m.ensureProjectsSchemaMigrated())
      .catch((projErr) => console.warn("[db.server] Projects schema note:", projErr?.message));
  } catch (err: any) {
    if (trySwitchLocalPort(err)) {
      globalThis.__skyrovix_schema_migrated = false;
      const retryPool = getDbPool();
      return ensureSchemaMigrated(retryPool);
    }
    console.warn("[db.server] MySQL connection verification non-fatal:", err.message);
    globalThis.__skyrovix_schema_migrated = true;
  }
}

export function sanitizeParamsForMysql(params?: any[]): any[] | undefined {
  if (!params || !Array.isArray(params)) return params;
  return params.map((p) => {
    if (typeof p === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(p)) {
      return p.slice(0, 19).replace("T", " ");
    }
    return p;
  });
}

export async function dbQuery<T = any>(
  text: string,
  params?: any[]
): Promise<QueryResult<T>> {
  let pool = getDbPool();
  if (!globalThis.__skyrovix_schema_migrated) {
    await ensureSchemaMigrated(pool);
    pool = getDbPool();
  }

  const prepared = prepareMysqlQueryAndParams(text, params);
  try {
    const [result] = await pool.query(prepared.sql, prepared.params);

    if (Array.isArray(result)) {
      return {
        rows: result as T[],
        rowCount: result.length,
      };
    }

    return {
      rows: [] as T[],
      rowCount: (result as any)?.affectedRows || 0,
    };
  } catch (err: any) {
    if (String(err?.message || "").includes("is_free_for_standard")) {
      try {
        await pool.query(
          "ALTER TABLE student_kits ADD COLUMN is_free_for_standard TINYINT(1) NOT NULL DEFAULT 0 AFTER price"
        );
        const [result] = await pool.query(prepared.sql, prepared.params);
        if (Array.isArray(result)) {
          return {
            rows: result as T[],
            rowCount: result.length,
          };
        }
        return {
          rows: [] as T[],
          rowCount: (result as any)?.affectedRows || 0,
        };
      } catch (retryErr: any) {
        console.warn("[dbQuery] auto-migration of is_free_for_standard failed:", retryErr?.message);
      }
    }

    if (trySwitchLocalPort(err)) {
      const retryPool = getDbPool();
      const [result] = await retryPool.query(prepared.sql, prepared.params);
      if (Array.isArray(result)) {
        return {
          rows: result as T[],
          rowCount: result.length,
        };
      }
      return {
        rows: [] as T[],
        rowCount: (result as any)?.affectedRows || 0,
      };
    }
    throw err;
  }
}

export interface DbTransactionClient {
  query: <T = any>(text: string, params?: any[]) => Promise<QueryResult<T>>;
}

export async function withTransaction<T>(
  callback: (client: DbTransactionClient) => Promise<T>
): Promise<T> {
  let pool = getDbPool();
  if (!globalThis.__skyrovix_schema_migrated) {
    await ensureSchemaMigrated(pool);
    pool = getDbPool();
  }

  let connection;
  try {
    connection = await pool.getConnection();
  } catch (err: any) {
    if (trySwitchLocalPort(err)) {
      pool = getDbPool();
      connection = await pool.getConnection();
    } else {
      throw err;
    }
  }

  try {
    await connection.beginTransaction();

    const client: DbTransactionClient = {
      query: async <R = any>(text: string, params?: any[]) => {
        const prepared = prepareMysqlQueryAndParams(text, params);
        const [result] = await connection.query(prepared.sql, prepared.params);
        if (Array.isArray(result)) {
          return {
            rows: result as R[],
            rowCount: result.length,
          };
        }
        return {
          rows: [] as R[],
          rowCount: (result as any)?.affectedRows || 0,
        };
      },
    };

    const result = await callback(client);
    await connection.commit();
    return result;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}
