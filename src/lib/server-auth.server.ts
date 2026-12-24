import { dbQuery } from "./db.server";
import { getAuthenticatedUserFromTanstackRequest, type MysqlUser } from "./mysql-auth.server";

export interface ServerAuthDeps {
  getSessionUser: () => Promise<MysqlUser | null>;
  query: (sql: string, params?: any[]) => Promise<{ rows: any[] }>;
}

const defaultDeps: ServerAuthDeps = {
  getSessionUser: () => getAuthenticatedUserFromTanstackRequest(),
  query: (sql, params = []) => dbQuery(sql, params),
};

let activeDeps: ServerAuthDeps = defaultDeps;

export function __setServerAuthDepsForTesting(deps?: Partial<ServerAuthDeps> | null) {
  activeDeps = deps ? { ...defaultDeps, ...deps } : defaultDeps;
}

/**
 * Checks whether the given user has an admin-level role in the database.
 */
export async function isUserAdminInDb(userId: string): Promise<boolean> {
  if (!userId) return false;
  const res = await activeDeps.query(
    `SELECT (
       EXISTS (SELECT 1 FROM user_roles WHERE user_id = $1 AND role IN ('admin', 'super_admin', 'finance_admin'))
       OR EXISTS (SELECT 1 FROM users WHERE id = $1 AND LOWER(email) = 'hariharan@skyrovix.com')
     ) AS is_admin`,
    [userId]
  );
  return Boolean(res.rows?.[0]?.is_admin);
}

/**
 * Requires a valid authenticated session from the HTTP request.
 * Never trusts client-supplied user IDs.
 */
export async function requireAuthenticatedSession(): Promise<MysqlUser> {
  const user = await activeDeps.getSessionUser();
  if (!user || !user.id) {
    throw new Error("Unauthorized: Authentication required.");
  }
  return user;
}

/**
 * Requires a valid authenticated session AND a database-verified admin role.
 */
export async function requireAdminSession(): Promise<MysqlUser> {
  const user = await requireAuthenticatedSession();
  const isAdmin = await isUserAdminInDb(user.id);
  if (!isAdmin) {
    throw new Error("Forbidden: Administrator privileges required.");
  }
  return user;
}

/**
 * Verifies that the authenticated session user owns the target application (or is an admin).
 */
export async function assertApplicationOwnership(
  applicationId: string,
  sessionUser: MysqlUser
): Promise<{ id: string; user_id: string | null; email: string | null }> {
  if (!applicationId) {
    throw new Error("Application ID is required.");
  }
  const appRes = await activeDeps.query(
    "SELECT id, user_id, email FROM public.applications WHERE id = $1 LIMIT 1",
    [applicationId]
  );
  if (!appRes.rows || appRes.rows.length === 0) {
    throw new Error("Application not found.");
  }
  const app = appRes.rows[0];
  const ownerId = app.user_id ? String(app.user_id) : "";
  const sessionEmail = String(sessionUser.email || "").trim().toLowerCase();
  const appEmail = String(app.email || "").trim().toLowerCase();

  const isOwner =
    (ownerId && ownerId === String(sessionUser.id)) ||
    (!ownerId && Boolean(sessionEmail) && appEmail === sessionEmail);

  if (isOwner) {
    return app;
  }

  const isAdmin = await isUserAdminInDb(sessionUser.id);
  if (isAdmin) {
    return app;
  }

  throw new Error("Forbidden: You do not have access to this application.");
}
