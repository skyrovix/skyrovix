import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { dbQuery } from "./db.server";
import type { MysqlUser } from "./mysql-auth.server";

const ALLOWED_TABLES = new Set([
  "users",
  "profiles",
  "user_roles",
  "applications",
  "tasks",
  "submissions",
  "submission_history",
  "payments",
  "payment_records",
  "certificates",
  "fee_settings",
  "fee_audit_logs",
  "cashfree_orders",
  "coupons",
  "coupon_redemptions",
  "reviews",
  "email_logs",
  "promotional_popups",
  "project_domains",
  "project_challenges",
  "project_enrollments",
  "project_submissions",
  "project_submission_files",
  "project_submission_history",
  "project_evaluations",
  "project_evaluation_scores",
  "project_certificates",
  "project_awards",
  "project_notifications",
  "courses",
  "course_topics",
  "course_tasks",
  "course_quiz_questions",
  "enrollments",
  "lesson_progress",
  "course_task_submissions",
  "quiz_attempts",
  "course_certificates",
  "topic_quiz_questions",
  "topic_quiz_attempts",
  "bookmarks",
  "notes",
  "achievement_definitions",
  "achievements",
  "leaderboard",
  "login_sessions",
  "student_kit_items",
  "student_kits",
  "student_kit_purchases",
  "guidance_schedules",
  "students",
  "registrations",
  "student_performance_evaluations",
  "internship_documents",
  "internship_document_requests",
  "document_approval_history",
  "earn_learn_settings",
  "referral_codes",
  "referrals",
  "referral_events",
  "points_wallets",
  "points_transactions",
  "social_promotions",
  "social_campaigns",
  "rewards",
  "reward_claims",
  "discount_campaigns",
  "leaderboard_records",
  "payments",
  "payment_records",
  "cashfree_orders",
  "coupon_redemptions",
  "achievements",
  "leaderboard",
  "earn_learn_audit_logs",
]);

const ADMIN_ONLY_READ_TABLES = new Set([
  "users",
  "admins",
  "email_logs",
  "fee_audit_logs",
  "earn_learn_audit_logs",
  "audit_logs",
]);

const ADMIN_ONLY_MUTATION_TABLES = new Set([
  "users",
  "admins",
  "user_roles",
  "fee_settings",
  "fee_audit_logs",
  "promotional_popups",
  "coupons",
  "courses",
  "course_topics",
  "course_tasks",
  "course_quiz_questions",
  "topic_quiz_questions",
  "enrollments",
  "lesson_progress",
  "quiz_attempts",
  "topic_quiz_attempts",
  "tasks",
  "certificates",
  "project_certificates",
  "course_certificates",
  "project_domains",
  "project_challenges",
  "project_evaluations",
  "project_evaluation_scores",
  "project_awards",
  "student_kit_items",
  "student_performance_evaluations",
  "internship_documents",
  "document_approval_history",
  "student_kits",
  "students",
  "registrations",
  "email_logs",
  "earn_learn_settings",
  "referral_codes",
  "referrals",
  "referral_events",
  "points_wallets",
  "points_transactions",
  "social_promotions",
  "social_campaigns",
  "rewards",
  "reward_claims",
  "discount_campaigns",
  "leaderboard_records",
  "payments",
  "payment_records",
  "cashfree_orders",
  "coupon_redemptions",
  "achievements",
  "leaderboard",
  "earn_learn_audit_logs",
]);

const PUBLIC_READ_TABLES = new Set([
  "courses",
  "course_topics",
  "course_tasks",
  "course_quiz_questions",
  "topic_quiz_questions",
  "tasks",
  "fee_settings",
  "promotional_popups",
  "reviews",
  "project_domains",
  "project_challenges",
  "project_awards",
  "student_kit_items",
  "student_kits",
  "achievement_definitions",
  "leaderboard",
  "leaderboard_records",
  "earn_learn_settings",
  "social_campaigns",
  "rewards",
  "discount_campaigns",
]);

const FILTERED_PUBLIC_CERT_TABLES = new Set([
  "certificates",
  "project_certificates",
  "course_certificates",
]);

const STAFF_ROLES = new Set(["admin", "super_admin", "finance_admin", "mentor", "support"]);

function isStaffUser(user?: MysqlUser | null): boolean {
  const role = String(user?.app_metadata?.role || "").toLowerCase();
  return STAFF_ROLES.has(role);
}

const LIVE_URL_MANDATORY_DOMAINS = new Set([
  "fullstack",
  "fullstackdevelopment",
  "mern",
  "mernstack",
  "mernstackdevelopment",
  "mean",
  "meanstack",
  "meanstackdevelopment",
]);

function isLiveUrlMandatoryDomain(domain?: unknown): boolean {
  const norm = String(domain || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  return LIVE_URL_MANDATORY_DOMAINS.has(norm);
}

function isValidVercelLiveUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`);
    const host = parsed.hostname.toLowerCase();
    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      host.endsWith(".vercel.app") &&
      host.split(".").length >= 3 &&
      Boolean(host.split(".")[0])
    );
  } catch {
    return false;
  }
}

const NEVER_SELECT_COLUMNS: Record<string, Set<string>> = {
  users: new Set(["password_hash"]),
};

const NON_STAFF_NEVER_SELECT_COLUMNS: Record<string, Set<string>> = {
  course_quiz_questions: new Set(["correct_index"]),
  topic_quiz_questions: new Set(["correct_index"]),
};

export function getBlockedSelectColumns(table?: string, isStaff = false): Set<string> {
  if (!table) return new Set<string>();
  const blocked = new Set<string>(NEVER_SELECT_COLUMNS[table] || []);
  if (!isStaff && NON_STAFF_NEVER_SELECT_COLUMNS[table]) {
    for (const col of NON_STAFF_NEVER_SELECT_COLUMNS[table]) {
      blocked.add(col);
    }
  }
  return blocked;
}

function isSafeIdentifier(str: string): boolean {
  return /^[a-zA-Z0-9_]+$/.test(str);
}

async function sanitizeSelectColumns(selectStr?: string, table?: string, isStaff = false): Promise<string> {
  const validCols = table ? await getTableColumns(table) : null;
  const blocked = getBlockedSelectColumns(table, isStaff);

  if (!selectStr || selectStr.includes("*")) {
    if (blocked.size > 0 && validCols && validCols.size > 0) {
      const safeAll = [...validCols].filter((c) => !blocked.has(c.toLowerCase()));
      if (safeAll.length > 0) return safeAll.map((c) => `\`${c}\``).join(", ");
    }
    return "*";
  }
  // Strip nested relations like table(...) or table!inner(...)
  const stripped = selectStr.replace(/[a-zA-Z0-9_!]+\([^)]*\)/g, "");
  const cols = stripped
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
  const safeCols = cols.filter((c) => {
    if (!isSafeIdentifier(c)) return false;
    if (blocked.has(c.toLowerCase())) return false;
    if (validCols && validCols.size > 0 && !validCols.has(c.toLowerCase())) return false;
    return true;
  });
  if (safeCols.length > 0) return safeCols.map((c) => `\`${c}\``).join(", ");
  if (blocked.size > 0 && validCols && validCols.size > 0) {
    const safeAll = [...validCols].filter((c) => !blocked.has(c.toLowerCase()));
    if (safeAll.length > 0) return safeAll.map((c) => `\`${c}\``).join(", ");
  }
  return "*";
}

const tableColumnsCache = new Map<string, Set<string>>();

async function getTableColumns(table: string): Promise<Set<string>> {
  if (tableColumnsCache.has(table)) {
    return tableColumnsCache.get(table)!;
  }
  try {
    const cols = await dbQuery(`DESCRIBE \`${table}\``);
    const set = new Set<string>((cols.rows || []).map((r: any) => r.Field.toLowerCase()));
    tableColumnsCache.set(table, set);
    return set;
  } catch {
    return new Set<string>();
  }
}

export interface MysqlFilter {
  type: "eq" | "neq" | "in" | "lte" | "gte" | "gt" | "lt" | "like" | "ilike" | "is" | "not" | "contains";
  column: string;
  operator?: string;
  value?: any;
  values?: any[];
}

export interface MysqlQueryRequest {
  action: "select" | "insert" | "update" | "delete" | "upsert";
  table: string;
  select?: string;
  values?: any;
  filters?: MysqlFilter[];
  order?: { column: string; ascending?: boolean };
  limit?: number;
  single?: boolean;
  maybeSingle?: boolean;
  count?: "exact" | "planned" | "estimated";
  head?: boolean;
}

function buildWhereParts(filters: MysqlFilter[] | undefined, tableCols: Set<string>): { whereParts: string[]; params: any[] } {
  const whereParts: string[] = [];
  const params: any[] = [];
  if (!filters || filters.length === 0) return { whereParts, params };

  for (const f of filters) {
    if (!isSafeIdentifier(f.column)) continue;
    if (tableCols.size > 0 && !tableCols.has(f.column.toLowerCase())) continue;

    if (f.type === "eq") {
      if (f.value === null) {
        whereParts.push(`\`${f.column}\` IS NULL`);
      } else {
        whereParts.push(`\`${f.column}\` = ?`);
        params.push(f.value);
      }
    } else if (f.type === "neq") {
      if (f.value === null) {
        whereParts.push(`\`${f.column}\` IS NOT NULL`);
      } else {
        whereParts.push(`(\`${f.column}\` != ? OR \`${f.column}\` IS NULL)`);
        params.push(f.value);
      }
    } else if (f.type === "gt") {
      whereParts.push(`\`${f.column}\` > ?`);
      params.push(f.value);
    } else if (f.type === "gte") {
      whereParts.push(`\`${f.column}\` >= ?`);
      params.push(f.value);
    } else if (f.type === "lt") {
      whereParts.push(`\`${f.column}\` < ?`);
      params.push(f.value);
    } else if (f.type === "lte") {
      whereParts.push(`\`${f.column}\` <= ?`);
      params.push(f.value);
    } else if (f.type === "like" || f.type === "ilike") {
      whereParts.push(`\`${f.column}\` LIKE ?`);
      params.push(f.value);
    } else if (f.type === "is") {
      if (f.value === null) {
        whereParts.push(`\`${f.column}\` IS NULL`);
      } else if (f.value === true) {
        whereParts.push(`\`${f.column}\` IS TRUE`);
      } else if (f.value === false) {
        whereParts.push(`\`${f.column}\` IS FALSE`);
      } else {
        whereParts.push(`\`${f.column}\` = ?`);
        params.push(f.value);
      }
    } else if (f.type === "not") {
      if (f.operator === "is" && f.value === null) {
        whereParts.push(`\`${f.column}\` IS NOT NULL`);
      } else if (f.operator === "in") {
        const vals = Array.isArray(f.value) ? f.value : (Array.isArray(f.values) ? f.values : []);
        if (vals.length === 0) {
          whereParts.push("1=1");
        } else {
          whereParts.push(`\`${f.column}\` NOT IN (${vals.map(() => "?").join(", ")})`);
          params.push(...vals);
        }
      } else if (f.operator === "eq") {
        whereParts.push(`(\`${f.column}\` != ? OR \`${f.column}\` IS NULL)`);
        params.push(f.value);
      } else if (f.operator === "neq") {
        whereParts.push(`\`${f.column}\` = ?`);
        params.push(f.value);
      } else {
        if (f.value === null) {
          whereParts.push(`\`${f.column}\` IS NOT NULL`);
        } else {
          whereParts.push(`NOT (\`${f.column}\` = ?)`);
          params.push(f.value);
        }
      }
    } else if (f.type === "contains") {
      whereParts.push(`\`${f.column}\` LIKE ?`);
      params.push(`%${f.value}%`);
    } else if (f.type === "in") {
      const vals = Array.isArray(f.values) ? f.values : (Array.isArray(f.value) ? f.value : []);
      if (vals.length === 0) {
        whereParts.push("1=0");
      } else {
        whereParts.push(`\`${f.column}\` IN (${vals.map(() => "?").join(", ")})`);
        params.push(...vals);
      }
    }
  }

  return { whereParts, params };
}

function buildOwnerScopeWhere(
  table: string,
  tableCols: Set<string>,
  currentUser: MysqlUser
): { clause: string | null; params: any[] } {
  const userId = String(currentUser.id);
  const email = String(currentUser.email || "").toLowerCase().trim();

  if (table === "profiles") {
    return { clause: "`id` = ?", params: [userId] };
  }
  if (table === "applications") {
    return { clause: "(`user_id` = ? OR LOWER(`email`) = ?)", params: [userId, email] };
  }
  if (table === "submission_history") {
    return {
      clause:
        "(`changed_by` = ? OR `submission_id` IN (SELECT s.id FROM submissions s INNER JOIN applications a ON s.application_id = a.id WHERE a.user_id = ? OR LOWER(a.email) = ?))",
      params: [userId, userId, email],
    };
  }
  if (tableCols.has("user_id")) {
    return { clause: "`user_id` = ?", params: [userId] };
  }
  if (tableCols.has("student_id")) {
    return { clause: "`student_id` = ?", params: [userId] };
  }
  if (tableCols.has("application_id")) {
    return {
      clause: "`application_id` IN (SELECT id FROM applications WHERE user_id = ? OR LOWER(email) = ?)",
      params: [userId, email],
    };
  }
  return { clause: null, params: [] };
}

function sanitizeNonStaffMutationItem(table: string, rawItem: Record<string, any>, currentUser: MysqlUser): Record<string, any> {
  const item = { ...rawItem };
  const userId = String(currentUser.id);

  if (table === "applications") {
    delete item.verified;
    delete item.all_tasks_verified;
    delete item.certificate_payment_status;
    delete item.certificate_generated;
    delete item.payment_verified;
    if ("status" in item && item.status !== "pending") {
      delete item.status;
    }
  } else if (table === "submissions" || table === "project_submissions" || table === "course_task_submissions") {
    delete item.reviewed_at;
    delete item.reviewed_by;
    delete item.feedback;
    if ("status" in item && item.status !== "pending") {
      item.status = "pending";
    }
  } else if (table === "payments" || table === "payment_records" || table === "cashfree_orders") {
    delete item.verified_at;
    delete item.verified_by;
    if ("status" in item && item.status !== "pending") {
      delete item.status;
    }
  } else if (table === "submission_history") {
    item.changed_by = userId;
  } else if (table === "reviews") {
    const ratingNum = Number(item.rating);
    item.rating = Number.isFinite(ratingNum) ? Math.min(5, Math.max(1, Math.round(ratingNum))) : 5;
    item.status = "approved";
  }

  return item;
}

export async function executeMysqlQuery(
  req: MysqlQueryRequest,
  currentUser?: MysqlUser | null
): Promise<{ data: any; count: number | null; error: any }> {
  const table = req.table?.replace(/^public\./, "");
  if (!ALLOWED_TABLES.has(table)) {
    return { data: null, count: null, error: { message: `Table '${req.table}' not permitted or does not exist` } };
  }

  const isStaff = isStaffUser(currentUser);

  // Enforce authentication & role boundaries
  if (req.action === "select") {
    if (ADMIN_ONLY_READ_TABLES.has(table) && !isStaff) {
      return {
        data: null,
        count: null,
        error: { message: `Forbidden: Administrator privileges required to read '${table}'.` },
      };
    }
    if (!PUBLIC_READ_TABLES.has(table) && !FILTERED_PUBLIC_CERT_TABLES.has(table) && !currentUser) {
      return {
        data: null,
        count: null,
        error: { message: `Unauthorized: Authentication required to access '${table}'.` },
      };
    }
  } else {
    if (!currentUser) {
      return {
        data: null,
        count: null,
        error: { message: `Unauthorized: Authentication required to modify '${table}'.` },
      };
    }
    if (ADMIN_ONLY_MUTATION_TABLES.has(table) && !isStaff) {
      return {
        data: null,
        count: null,
        error: { message: `Forbidden: Administrator privileges required to modify '${table}'.` },
      };
    }
  }

  try {
    const tableCols = await getTableColumns(table);

    // 1. SELECT
    if (req.action === "select") {
      const selectCols = await sanitizeSelectColumns(req.select, table, isStaff);
      const { whereParts, params } = buildWhereParts(req.filters, tableCols);

      if (FILTERED_PUBLIC_CERT_TABLES.has(table) && !currentUser && whereParts.length === 0) {
        return {
          data: null,
          count: null,
          error: { message: "Forbidden: Certificate verification queries require a certificate identifier filter." },
        };
      }

      if (!isStaff && !PUBLIC_READ_TABLES.has(table) && !FILTERED_PUBLIC_CERT_TABLES.has(table) && currentUser) {
        const scope = buildOwnerScopeWhere(table, tableCols, currentUser);
        if (!scope.clause) {
          return {
            data: null,
            count: null,
            error: { message: `Forbidden: Access denied to '${table}'.` },
          };
        }
        whereParts.push(scope.clause);
        params.push(...scope.params);
      }

      let sql = `SELECT ${selectCols} FROM \`${table}\``;
      if (whereParts.length > 0) {
        sql += ` WHERE ${whereParts.join(" AND ")}`;
      }

      let totalCount: number | null = null;
      if (req.count === "exact" || req.head) {
        let countSql = `SELECT COUNT(*) AS total_count FROM \`${table}\``;
        if (whereParts.length > 0) {
          countSql += ` WHERE ${whereParts.join(" AND ")}`;
        }
        try {
          const countRes = await dbQuery(countSql, params);
          totalCount = Number(countRes.rows[0]?.total_count ?? 0);
        } catch {
          totalCount = 0;
        }
      }

      if (req.head) {
        return { data: [], count: totalCount, error: null };
      }

      if (req.order && isSafeIdentifier(req.order.column)) {
        let orderCol = req.order.column;
        if (tableCols.size > 0 && !tableCols.has(orderCol.toLowerCase())) {
          orderCol = tableCols.has("created_at") ? "created_at" : "";
        }
        if (orderCol) {
          const dir = req.order.ascending ? "ASC" : "DESC";
          sql += ` ORDER BY \`${orderCol}\` ${dir}`;
        }
      }

      if (req.single || req.maybeSingle) {
        sql += ` LIMIT 1`;
      } else if (typeof req.limit === "number" && req.limit > 0) {
        sql += ` LIMIT ${Math.floor(req.limit)}`;
      }

      const res = await dbQuery(sql, params);
      let rows = res.rows || [];

      const blockedCols = getBlockedSelectColumns(table, isStaff);
      if (blockedCols.size > 0) {
        for (const r of rows) {
          if (r && typeof r === "object") {
            for (const col of blockedCols) {
              delete r[col];
            }
          }
        }
      }

      // Automatically parse known JSON/array columns if returned as JSON strings from MySQL
      const jsonCols = ["key_points", "technologies", "raw_user_meta_data", "learning_outcomes", "curriculum", "projects", "skills", "benefits", "faqs"];
      if (rows.length > 0) {
        for (const r of rows) {
          if (!r || typeof r !== "object") continue;
          for (const col of jsonCols) {
            if (typeof r[col] === "string" && (r[col].startsWith("[") || r[col].startsWith("{"))) {
              try {
                r[col] = JSON.parse(r[col]);
              } catch {}
            }
          }
        }
      }

      // Hydrate relations if requested
      if (req.select && rows.length > 0) {
        if (table === "submissions") {
          if (req.select.includes("applications")) {
            const appIds = [...new Set(rows.map((r: any) => r.application_id).filter(Boolean))];
            if (appIds.length > 0) {
              const appRes = await dbQuery(
                `SELECT * FROM applications WHERE id IN (${appIds.map(() => "?").join(", ")})`,
                appIds
              );
              const appMap = new Map((appRes.rows || []).map((a: any) => [a.id, a]));
              rows.forEach((r: any) => {
                r.applications = appMap.get(r.application_id) || null;
              });
            }
          }
          if (req.select.includes("tasks")) {
            const taskIds = [...new Set(rows.map((r: any) => r.task_id).filter(Boolean))];
            if (taskIds.length > 0) {
              const taskRes = await dbQuery(
                `SELECT * FROM tasks WHERE id IN (${taskIds.map(() => "?").join(", ")})`,
                taskIds
              );
              const taskMap = new Map((taskRes.rows || []).map((t: any) => [t.id, t]));
              rows.forEach((r: any) => {
                r.tasks = taskMap.get(r.task_id) || null;
              });
            }
          }
        } else if (table === "certificates") {
          if (req.select.includes("applications")) {
            const appIds = [...new Set(rows.map((r: any) => r.application_id).filter(Boolean))];
            const internIds = [...new Set(rows.map((r: any) => r.intern_id).filter(Boolean))];
            const studentIds = [...new Set(rows.map((r: any) => r.student_id).filter(Boolean))];

            let appRows: any[] = [];
            if (appIds.length > 0) {
              const appRes = await dbQuery(
                `SELECT * FROM applications WHERE id IN (${appIds.map(() => "?").join(", ")})`,
                appIds
              );
              appRows = appRes.rows || [];
            }

            const foundAppIds = new Set(appRows.map((a: any) => a.id));
            const missingRows = rows.filter((r: any) => !r.application_id || !foundAppIds.has(r.application_id));
            if (missingRows.length > 0) {
              const fallbackInternIds = [...new Set(missingRows.map((r: any) => r.intern_id).filter(Boolean))];
              if (fallbackInternIds.length > 0) {
                const fallbackRes = await dbQuery(
                  `SELECT * FROM applications WHERE intern_id IN (${fallbackInternIds.map(() => "?").join(", ")})`,
                  fallbackInternIds
                );
                (fallbackRes.rows || []).forEach((a: any) => {
                  if (!foundAppIds.has(a.id)) {
                    appRows.push(a);
                    foundAppIds.add(a.id);
                  }
                });
              }

              const fallbackStudentIds = [...new Set(missingRows.map((r: any) => r.student_id).filter(Boolean))];
              if (fallbackStudentIds.length > 0) {
                const fallbackStudentRes = await dbQuery(
                  `SELECT * FROM applications WHERE user_id IN (${fallbackStudentIds.map(() => "?").join(", ")})`,
                  fallbackStudentIds
                );
                (fallbackStudentRes.rows || []).forEach((a: any) => {
                  if (!foundAppIds.has(a.id)) {
                    appRows.push(a);
                    foundAppIds.add(a.id);
                  }
                });
              }
            }

            const appById = new Map(appRows.map((a: any) => [a.id, a]));
            const appByInternId = new Map(appRows.filter((a: any) => a.intern_id).map((a: any) => [a.intern_id, a]));
            const appByUserId = new Map(appRows.filter((a: any) => a.user_id).map((a: any) => [a.user_id, a]));

            // Profiles fallback if application record has missing email or no application
            const userIdsToFetch = [...new Set(rows.map((r: any) => r.student_id).filter(Boolean))];
            let profMap = new Map<string, any>();
            if (userIdsToFetch.length > 0) {
              try {
                const profRes = await dbQuery(
                  `SELECT id, email, full_name FROM profiles WHERE id IN (${userIdsToFetch.map(() => "?").join(", ")})`,
                  userIdsToFetch
                );
                profMap = new Map((profRes.rows || []).map((p: any) => [p.id, p]));
              } catch {}
            }

            rows.forEach((r: any) => {
              const matchedApp =
                (r.application_id ? appById.get(r.application_id) : null) ||
                (r.intern_id ? appByInternId.get(r.intern_id) : null) ||
                (r.student_id ? appByUserId.get(r.student_id) : null) ||
                null;

              const prof = r.student_id ? profMap.get(r.student_id) : null;
              const resolvedEmail = matchedApp?.email || prof?.email || null;

              if (matchedApp) {
                r.applications = {
                  ...matchedApp,
                  email: resolvedEmail || matchedApp.email,
                };
              } else if (prof) {
                r.applications = {
                  id: r.application_id || r.id,
                  full_name: r.student_name || prof.full_name,
                  email: prof.email,
                  user_id: r.student_id,
                  intern_id: r.intern_id,
                  domain: r.domain,
                  status: "completed",
                  email_status: "sent",
                };
              } else {
                r.applications = null;
              }

              r.email = resolvedEmail || r.email || null;
            });
          }
        } else if (table === "payments") {
          if (req.select.includes("applications")) {
            const appIds = [...new Set(rows.map((r: any) => r.application_id).filter(Boolean))];
            if (appIds.length > 0) {
              const appRes = await dbQuery(
                `SELECT * FROM applications WHERE id IN (${appIds.map(() => "?").join(", ")})`,
                appIds
              );
              const appMap = new Map((appRes.rows || []).map((a: any) => [a.id, a]));
              rows.forEach((r: any) => {
                r.applications = appMap.get(r.application_id) || null;
              });
            }
          }
        } else if (table === "project_submissions") {
          if (req.select.includes("project_challenges")) {
            const challengeIds = [...new Set(rows.map((r: any) => r.challenge_id || r.project_id).filter(Boolean))];
            if (challengeIds.length > 0) {
              const chalRes = await dbQuery(
                `SELECT * FROM project_challenges WHERE id IN (${challengeIds.map(() => "?").join(", ")})`,
                challengeIds
              );
              const chalMap = new Map((chalRes.rows || []).map((c: any) => [c.id, c]));
              rows.forEach((r: any) => {
                r.project_challenges = chalMap.get(r.challenge_id || r.project_id) || null;
              });
            }
          }
        }
      }

      if (req.single) {
        if (rows.length === 0) {
          return { data: null, count: totalCount ?? 0, error: { message: "JSON object requested, multiple (or no) rows returned", code: "PGRST116" } };
        }
        return { data: rows[0], count: totalCount ?? 1, error: null };
      }

      if (req.maybeSingle) {
        return { data: rows[0] || null, count: totalCount ?? (rows[0] ? 1 : 0), error: null };
      }

      return { data: rows, count: totalCount ?? rows.length, error: null };
    }

    // 2. INSERT
    if (req.action === "insert") {
      const items = Array.isArray(req.values) ? req.values : [req.values];
      if (items.length === 0 || !items[0]) {
        return { data: req.single ? null : [], count: null, error: null };
      }

      const validCols = await getTableColumns(table);
      const insertedRows: any[] = [];
      for (const rawItem of items) {
        let item = isStaff ? { ...rawItem } : sanitizeNonStaffMutationItem(table, rawItem, currentUser!);
        if (!isStaff && table === "submissions" && Number(item.task_number) !== 0 && isLiveUrlMandatoryDomain(item.domain)) {
          const live = String(item.deployed_url || "").trim();
          if (!live || !isValidVercelLiveUrl(live)) {
            return {
              data: null,
              count: null,
              error: {
                message:
                  "A valid Vercel Live URL (*.vercel.app) is compulsory for Full Stack, MERN Stack, and MEAN Stack submissions.",
              },
            };
          }
        }
        if (!isStaff && currentUser) {
          if (table === "profiles") item.id = currentUser.id;
          if (validCols.has("user_id")) item.user_id = currentUser.id;
          if (validCols.has("student_id")) item.student_id = currentUser.id;
        }
        if (!item.id && table !== "courses") {
          item.id = crypto.randomUUID();
        }

        const keys = Object.keys(item).filter((k) => isSafeIdentifier(k) && (validCols.size === 0 || validCols.has(k.toLowerCase())));
        const placeholders = keys.map(() => "?");
        const values = keys.map((k) => {
          const val = item[k];
          if (val !== null && typeof val === "object" && !(val instanceof Date)) {
            return JSON.stringify(val);
          }
          return val;
        });

        const updateParts = keys
          .filter((k) => k !== "id")
          .map((k) => `\`${k}\` = VALUES(\`${k}\`)`);

        let sql = `INSERT INTO \`${table}\` (\`${keys.join("`, `")}\`) VALUES (${placeholders.join(", ")})`;
        if (table === "submissions" && updateParts.length > 0) {
          sql += ` ON DUPLICATE KEY UPDATE ${updateParts.join(", ")}`;
        }

        await dbQuery(sql, values);
        insertedRows.push(item);
      }

      const returnData = (req.single || req.maybeSingle)
        ? (insertedRows[0] || null)
        : (Array.isArray(req.values) ? insertedRows : insertedRows[0]);

      return { data: returnData, count: null, error: null };
    }

    // 3. UPDATE
    if (req.action === "update") {
      const updates = isStaff
        ? (req.values || {})
        : sanitizeNonStaffMutationItem(table, req.values || {}, currentUser!);
      if (!isStaff && table === "submissions" && "deployed_url" in updates && Number(updates.task_number ?? 1) !== 0) {
        const domainFromReq = updates.domain || req.filters?.find((f) => f.column === "domain")?.value;
        if (isLiveUrlMandatoryDomain(domainFromReq)) {
          const live = String(updates.deployed_url || "").trim();
          if (!live || !isValidVercelLiveUrl(live)) {
            return {
              data: null,
              count: null,
              error: {
                message:
                  "A valid Vercel Live URL (*.vercel.app) is compulsory for Full Stack, MERN Stack, and MEAN Stack submissions.",
              },
            };
          }
        }
      }
      const validCols = await getTableColumns(table);
      const keys = Object.keys(updates).filter((k) => isSafeIdentifier(k) && (validCols.size === 0 || validCols.has(k.toLowerCase())));
      if (keys.length === 0) {
        return { data: req.single ? updates : [updates], count: null, error: null };
      }

      const setParts: string[] = [];
      const setParams: any[] = [];

      for (const k of keys) {
        setParts.push(`\`${k}\` = ?`);
        const val = updates[k];
        if (val !== null && typeof val === "object" && !(val instanceof Date)) {
          setParams.push(JSON.stringify(val));
        } else {
          setParams.push(val);
        }
      }

      const { whereParts, params: whereParams } = buildWhereParts(req.filters, validCols);

      if (!isStaff && currentUser) {
        const scope = buildOwnerScopeWhere(table, validCols, currentUser);
        if (!scope.clause) {
          return { data: null, count: null, error: { message: `Forbidden: Cannot update '${table}'.` } };
        }
        whereParts.push(scope.clause);
        whereParams.push(...scope.params);
      }

      if (whereParts.length === 0) {
        return {
          data: null,
          count: null,
          error: { message: "Safety restriction: UPDATE operations must specify filter conditions." },
        };
      }

      let sql = `UPDATE \`${table}\` SET ${setParts.join(", ")} WHERE ${whereParts.join(" AND ")}`;

      await dbQuery(sql, [...setParams, ...whereParams]);
      return { data: req.single ? updates : (Array.isArray(updates) ? updates : [updates]), count: null, error: null };
    }

    // 4. UPSERT
    if (req.action === "upsert") {
      const items = Array.isArray(req.values) ? req.values : [req.values];
      const validCols = await getTableColumns(table);
      const results: any[] = [];

      for (const rawItem of items) {
        const item = isStaff ? { ...rawItem } : sanitizeNonStaffMutationItem(table, rawItem, currentUser!);
        if (!isStaff && currentUser) {
          if (table === "profiles") item.id = currentUser.id;
          if (validCols.has("user_id")) item.user_id = currentUser.id;
          if (validCols.has("student_id")) item.student_id = currentUser.id;
        }
        if (table === "reviews" && !item.id && item.user_id && item.target_type && item.target_id) {
          const existingRev = await dbQuery(
            "SELECT id FROM reviews WHERE user_id = ? AND target_type = ? AND target_id = ? LIMIT 1",
            [item.user_id, item.target_type, item.target_id]
          );
          if (existingRev.rows?.[0]?.id) {
            item.id = existingRev.rows[0].id;
          }
        }
        if (!item.id && !item.key && !item.domain && !item.code) {
          item.id = crypto.randomUUID();
        }

        const keys = Object.keys(item).filter((k) => isSafeIdentifier(k) && (validCols.size === 0 || validCols.has(k.toLowerCase())));
        const placeholders = keys.map(() => "?");
        const values = keys.map((k) => {
          const val = item[k];
          if (val !== null && typeof val === "object" && !(val instanceof Date)) {
            return JSON.stringify(val);
          }
          return val;
        });

        const updateParts = keys
          .filter((k) => k !== "id")
          .map((k) => `\`${k}\` = VALUES(\`${k}\`)`);

        let sql = `INSERT INTO \`${table}\` (\`${keys.join("`, `")}\`) VALUES (${placeholders.join(", ")})`;
        if (updateParts.length > 0) {
          sql += ` ON DUPLICATE KEY UPDATE ${updateParts.join(", ")}`;
        }

        await dbQuery(sql, values);
        results.push(item);
      }

      const returnData = (req.single || req.maybeSingle)
        ? (results[0] || null)
        : (Array.isArray(req.values) ? results : results[0]);

      return { data: returnData, count: null, error: null };
    }

    // 5. DELETE
    if (req.action === "delete") {
      const validCols = await getTableColumns(table);
      const { whereParts, params: whereParams } = buildWhereParts(req.filters, validCols);

      if (!isStaff && currentUser) {
        if (table === "applications") {
          return { data: null, count: null, error: { message: "Forbidden: Students cannot delete internship applications." } };
        }
        const scope = buildOwnerScopeWhere(table, validCols, currentUser);
        if (!scope.clause) {
          return { data: null, count: null, error: { message: `Forbidden: Cannot delete from '${table}'.` } };
        }
        whereParts.push(scope.clause);
        whereParams.push(...scope.params);
      }

      if (whereParts.length === 0) {
        return {
          data: null,
          count: null,
          error: { message: "Safety restriction: DELETE operations must specify filter conditions." },
        };
      }

      let sql = `DELETE FROM \`${table}\` WHERE ${whereParts.join(" AND ")}`;

      await dbQuery(sql, whereParams);
      return { data: null, count: null, error: null };
    }

    return { data: null, count: null, error: { message: `Unsupported action: ${req.action}` } };
  } catch (err: any) {
    console.error(`[executeMysqlQuery error on ${table}]:`, err);
    return { data: null, count: null, error: { message: err.message || "Database query failed" } };
  }
}

export async function executeMysqlRpc(
  fnName: string,
  params: Record<string, any> = {},
  currentUser?: MysqlUser | null
): Promise<{ data: any; error: any }> {
  try {
    if (fnName === "count_domain_applications") {
      const domain = params.p_domain || "";
      const res = await dbQuery("SELECT COUNT(*) AS total FROM applications WHERE domain = ?", [domain]);
      const total = Number(res.rows?.[0]?.total || 0);
      return { data: total, error: null };
    }

    if (fnName === "ensure_task" || fnName === "ensure_linkedin_task") {
      if (!currentUser) {
        return { data: null, error: { message: "Unauthorized: Sign in required to resolve tasks." } };
      }
      const domain = params.p_domain || "";
      const taskNumber = fnName === "ensure_linkedin_task" ? 0 : Number(params.p_task_number || 1);
      const title = params.p_title || (taskNumber === 0 ? "Share on LinkedIn" : `Task ${taskNumber}`);
      const description = params.p_description || "";

      // Check existing
      const existing = await dbQuery(
        "SELECT id FROM tasks WHERE domain = ? AND task_number = ? LIMIT 1",
        [domain, taskNumber]
      );
      if (existing.rows && existing.rows.length > 0) {
        return { data: existing.rows[0].id, error: null };
      }

      // Insert new
      const newId = crypto.randomUUID();
      await dbQuery(
        "INSERT INTO tasks (id, domain, task_number, title, description) VALUES (?, ?, ?, ?, ?)",
        [newId, domain, taskNumber, title, description]
      );
      return { data: newId, error: null };
    }

    if (fnName === "get_recent_reviews_with_profiles") {
      const limit = Math.min(50, Math.max(1, Number(params.p_limit || 12)));
      const res = await dbQuery(
        `SELECT r.id, r.user_id, r.target_type, r.target_id, r.rating, r.title, r.content, r.status, r.created_at, r.updated_at,
                p.full_name AS profile_full_name, p.photo_url AS profile_photo_url
         FROM reviews r
         LEFT JOIN profiles p ON p.id = r.user_id
         WHERE r.status = 'approved'
         ORDER BY r.created_at DESC
         LIMIT ?`,
        [limit]
      );
      const formatted = (res.rows || []).map((row: any) => ({
        id: row.id,
        user_id: row.user_id,
        target_type: row.target_type,
        target_id: row.target_id,
        rating: Number(row.rating),
        title: row.title,
        content: row.content,
        status: row.status,
        created_at: row.created_at,
        updated_at: row.updated_at,
        profiles: {
          full_name: row.profile_full_name || null,
          photo_url: row.profile_photo_url || null,
        },
      }));
      return { data: formatted, error: null };
    }

    if (fnName === "get_reviews_with_profiles") {
      const targetType = String(params.p_target_type || "");
      const targetId = String(params.p_target_id || "");
      const res = await dbQuery(
        `SELECT r.id, r.user_id, r.target_type, r.target_id, r.rating, r.title, r.content, r.status, r.created_at, r.updated_at,
                p.full_name AS profile_full_name, p.photo_url AS profile_photo_url
         FROM reviews r
         LEFT JOIN profiles p ON p.id = r.user_id
         WHERE r.target_type = ? AND r.target_id = ? AND r.status = 'approved'
         ORDER BY r.created_at DESC`,
        [targetType, targetId]
      );
      const formatted = (res.rows || []).map((row: any) => ({
        id: row.id,
        user_id: row.user_id,
        target_type: row.target_type,
        target_id: row.target_id,
        rating: Number(row.rating),
        title: row.title,
        content: row.content,
        status: row.status,
        created_at: row.created_at,
        updated_at: row.updated_at,
        profiles: {
          full_name: row.profile_full_name || null,
          photo_url: row.profile_photo_url || null,
        },
      }));
      return { data: formatted, error: null };
    }

    return { data: null, error: { message: `RPC '${fnName}' not implemented` } };
  } catch (err: any) {
    return { data: null, error: { message: err.message || "RPC execution failed" } };
  }
}

export async function saveUploadedFile(
  bucket: string,
  relativePath: string,
  buffer: Buffer
): Promise<{ path: string; publicUrl: string }> {
  const safeBucket = bucket.replace(/[^a-zA-Z0-9_-]/g, "");
  const cleanPath = relativePath
    .replace(/^(\.\.(\/|\\|$))+/, "")
    .replace(/^\/+/, "")
    .split(/[/\\]+/)
    .filter(Boolean)
    .map((seg) => seg.replace(/[^a-zA-Z0-9._-]/g, "_"))
    .join("/");

  const allowedExts = new Set([
    ".png", ".jpg", ".jpeg", ".webp", ".gif",
    ".pdf", ".zip", ".tar", ".gz", ".txt", ".csv",
  ]);
  const ext = path.extname(cleanPath).toLowerCase();
  if (ext && !allowedExts.has(ext)) {
    throw new Error(`Forbidden file upload: '${ext}' files are not permitted.`);
  }

  if (buffer.length > 25 * 1024 * 1024) {
    throw new Error("File exceeds maximum allowed upload size (25MB).");
  }

  const uploadsRoot = process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.resolve(process.cwd(), "public", "uploads");
  const uploadDir = path.resolve(uploadsRoot, safeBucket);
  const targetFile = path.resolve(uploadDir, cleanPath);

  // Security: prevent path traversal out of uploads dir
  if (!targetFile.startsWith(uploadDir)) {
    throw new Error("Invalid target file path");
  }

  await fs.mkdir(path.dirname(targetFile), { recursive: true });
  await fs.writeFile(targetFile, buffer);

  const publicUrl = `/uploads/${safeBucket}/${cleanPath.replace(/\\/g, "/")}`;
  return { path: cleanPath, publicUrl };
}
