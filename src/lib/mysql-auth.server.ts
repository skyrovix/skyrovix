import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { dbQuery } from "./db.server";

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("CRITICAL SECURITY ERROR: JWT_SECRET environment variable is missing in production.");
    }
    return "skyrovix_jwt_secret_dev_safe_fallback_key";
  }
  return secret;
}

const JWT_EXPIRES_IN = "30d";

export interface MysqlUser {
  id: string;
  email: string;
  user_metadata: {
    full_name?: string;
    [key: string]: any;
  };
  app_metadata: {
    provider: string;
    role?: string;
  };
  token_version?: number;
  created_at: string;
  updated_at: string;
}

export interface MysqlSession {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: MysqlUser;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (!password || !hash) return false;
  try {
    return await bcrypt.compare(password, hash);
  } catch {
    return false;
  }
}

export function generateToken(user: MysqlUser): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      user_metadata: user.user_metadata,
      app_metadata: user.app_metadata,
      tv: Number(user.token_version || 1),
    },
    getJwtSecret(),
    { expiresIn: JWT_EXPIRES_IN }
  );
}

export function extractTokenFromCookieHeader(cookieHeader?: string | null): string | null {
  if (!cookieHeader) return null;
  const parts = String(cookieHeader).split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === "skyrovix_session") {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        return part.slice(idx + 1).trim();
      }
    }
  }
  return null;
}

export function extractBearerOrCookieToken(
  authHeader?: string | null,
  cookieHeader?: string | null
): string | null {
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const t = authHeader.slice(7).trim();
    if (t) return t;
  } else if (authHeader && !authHeader.includes(" ") && authHeader.includes(".")) {
    return authHeader.trim();
  }
  return extractTokenFromCookieHeader(cookieHeader);
}

export function verifyJwtToken(token: string): any {
  try {
    return jwt.verify(token, getJwtSecret());
  } catch {
    return null;
  }
}

const ADMIN_PANEL_ROLES = new Set(["super_admin", "admin", "finance_admin", "mentor", "support"]);
const ROLE_PRIORITY_SQL =
  "(CASE r.role WHEN 'super_admin' THEN 1 WHEN 'admin' THEN 2 WHEN 'finance_admin' THEN 3 WHEN 'mentor' THEN 4 WHEN 'support' THEN 5 WHEN 'user' THEN 6 ELSE 7 END)";

export function userFromToken(token: string): MysqlUser | null {
  if (!token) return null;
  const cleanToken = token.startsWith("Bearer ") ? token.slice(7).trim() : token.trim();
  const payload = verifyJwtToken(cleanToken);
  if (!payload || !payload.sub) return null;
  const email = String(payload.email || "").toLowerCase().trim();
  const isSoleAdmin = email === "hariharan@skyrovix.com";
  const tokenRole = payload.app_metadata?.role || payload.role || "user";
  const role = isSoleAdmin
    ? "admin"
    : tokenRole === "super_admin"
    ? "admin"
    : ADMIN_PANEL_ROLES.has(tokenRole)
    ? tokenRole
    : "user";

  return {
    id: String(payload.sub),
    email,
    user_metadata: payload.user_metadata || {},
    app_metadata: { provider: "email", role },
    created_at: "",
    updated_at: "",
  };
}

function rowToUser(row: any): MysqlUser {
  let userMetadata: any = {};
  if (row.raw_user_meta_data) {
    userMetadata = typeof row.raw_user_meta_data === "string"
      ? JSON.parse(row.raw_user_meta_data)
      : row.raw_user_meta_data;
  }
  if (!userMetadata.full_name && row.full_name) {
    userMetadata.full_name = row.full_name;
  }

  return {
    id: String(row.id),
    email: String(row.email).toLowerCase(),
    user_metadata: userMetadata,
    app_metadata: { provider: "email", role: row.role || "user" },
    token_version: Number(row.token_version || 1),
    created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

export async function serverSignUp(
  email: string,
  password: string,
  fullName?: string
): Promise<{ user: MysqlUser | null; session: MysqlSession | null; error: string | null }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    return { user: null, session: null, error: "Email and password are required" };
  }

  try {
    const existing = await dbQuery("SELECT id FROM users WHERE email = ? LIMIT 1", [cleanEmail]);
    if (existing.rows && existing.rows.length > 0) {
      return { user: null, session: null, error: "User already registered" };
    }

    const userId = crypto.randomUUID();
    const passwordHash = await hashPassword(password);
    const resolvedName = fullName?.trim() || cleanEmail.split("@")[0];

    // 1. Create User
    await dbQuery(
      `INSERT INTO users (id, email, password_hash, full_name, raw_user_meta_data)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, cleanEmail, passwordHash, resolvedName, JSON.stringify({ full_name: resolvedName })]
    );

    // 2. Create Profile
    await dbQuery(
      `INSERT INTO profiles (id, email, full_name)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE full_name = VALUES(full_name)`,
      [userId, cleanEmail, resolvedName]
    );

    // 3. Assign Role (All public signups strictly receive 'user' role)
    const role = "user";

    await dbQuery(
      `INSERT INTO user_roles (id, user_id, role)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE role = VALUES(role)`,
      [crypto.randomUUID(), userId, role]
    );

    // 4. Auto-provision unified wallet + standard referral code immediately on signup
    try {
      const { withTransaction } = await import("./db.server");
      const { ensureStudentEarnLearnAccountTx } = await import("./earn-learn.server");
      await withTransaction(async (client) => {
        await ensureStudentEarnLearnAccountTx(client, userId, resolvedName);
      });
    } catch {
      // Non-fatal fallback if provisioned on first dashboard open
    }

    const user: MysqlUser = {
      id: userId,
      email: cleanEmail,
      user_metadata: { full_name: resolvedName },
      app_metadata: { provider: "email", role },
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const token = generateToken(user);
    const session: MysqlSession = {
      access_token: token,
      token_type: "bearer",
      expires_in: 30 * 24 * 3600,
      user,
    };

    return { user, session, error: null };
  } catch (err: any) {
    console.error("[serverSignUp error]:", err);
    return { user: null, session: null, error: err.message || "Failed to create account" };
  }
}

export async function serverSignIn(
  email: string,
  password: string
): Promise<{ user: MysqlUser | null; session: MysqlSession | null; error: string | null }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    return { user: null, session: null, error: "Email and password are required" };
  }

  try {
    const res = await dbQuery(
      `SELECT u.id, u.email, u.password_hash, u.full_name, u.raw_user_meta_data, u.status, u.token_version, u.created_at, u.updated_at, r.role
       FROM users u
       LEFT JOIN user_roles r ON r.user_id = u.id
       WHERE u.email = ?
       ORDER BY ${ROLE_PRIORITY_SQL} ASC
       LIMIT 1`,
      [cleanEmail]
    );

    if (!res.rows || res.rows.length === 0) {
      return { user: null, session: null, error: "Invalid login credentials" };
    }

    const row = res.rows[0];
    if (row.status === "Inactive" || row.status === "Suspended") {
      return { user: null, session: null, error: "Account is inactive or suspended. Contact support." };
    }

    const isPasswordValid = await verifyPassword(password, row.password_hash);
    if (!isPasswordValid) {
      return { user: null, session: null, error: "Invalid login credentials" };
    }

    // Ensure role is strictly 'admin' for hariharan@skyrovix.com and validated DB role for others
    const isSoleAdmin = cleanEmail === "hariharan@skyrovix.com";
    const dbRole = String(row.role || "user").toLowerCase();
    row.role = isSoleAdmin
      ? "admin"
      : dbRole === "super_admin"
      ? "admin"
      : ADMIN_PANEL_ROLES.has(dbRole)
      ? dbRole
      : "user";

    const user = rowToUser(row);

    // Auto-link any applications or profiles matching this email to this user.id
    try {
      await dbQuery(
        "UPDATE applications SET user_id = ? WHERE LOWER(TRIM(email)) = ? AND (user_id != ? OR user_id IS NULL)",
        [user.id, cleanEmail, user.id]
      );
    } catch (linkErr) {
      console.warn("[serverSignIn] Auto-link error:", linkErr);
    }

    const token = generateToken(user);
    const session: MysqlSession = {
      access_token: token,
      token_type: "bearer",
      expires_in: 30 * 24 * 3600,
      user,
    };

    return { user, session, error: null };
  } catch (err: any) {
    console.error("[serverSignIn error]:", err);
    return { user: null, session: null, error: err.message || "Failed to sign in" };
  }
}

export async function serverGetUser(
  tokenOrAuthHeader?: string | null,
  cookieHeader?: string | null
): Promise<{ user: MysqlUser | null; error: string | null }> {
  const cleanToken = extractBearerOrCookieToken(tokenOrAuthHeader, cookieHeader);
  if (!cleanToken) return { user: null, error: "No token provided" };
  const payload = verifyJwtToken(cleanToken);
  if (!payload || !payload.sub) {
    return { user: null, error: "Invalid or expired session" };
  }

  try {
    const res = await dbQuery(
      `SELECT u.id, u.email, u.full_name, u.raw_user_meta_data, u.status, u.token_version, u.created_at, u.updated_at, r.role
       FROM users u
       LEFT JOIN user_roles r ON r.user_id = u.id
       WHERE u.id = ?
       ORDER BY ${ROLE_PRIORITY_SQL} ASC
       LIMIT 1`,
      [payload.sub]
    );

    if (!res.rows || res.rows.length === 0) {
      return { user: null, error: "User not found" };
    }

    const row = res.rows[0];
    if (row.status === "Inactive" || row.status === "Suspended") {
      return { user: null, error: "Account is inactive or suspended" };
    }
    if (Number(payload.tv || 1) !== Number(row.token_version || 1)) {
      return { user: null, error: "Session has been revoked. Please sign in again." };
    }

    const isSoleAdmin = String(row.email).toLowerCase().trim() === "hariharan@skyrovix.com";
    const dbRole = String(row.role || "user").toLowerCase();
    row.role = isSoleAdmin
      ? "admin"
      : dbRole === "super_admin"
      ? "admin"
      : ADMIN_PANEL_ROLES.has(dbRole)
      ? dbRole
      : "user";

    return { user: rowToUser(row), error: null };
  } catch (err: any) {
    return { user: null, error: err.message || "Failed to fetch user" };
  }
}

export async function getAuthenticatedUserFromTanstackRequest(): Promise<MysqlUser | null> {
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const req = getRequest();
    const authHeader = req?.headers?.get?.("authorization") || "";
    const cookieHeader = req?.headers?.get?.("cookie") || "";
    if (!authHeader && !cookieHeader) return null;
    const res = await serverGetUser(authHeader, cookieHeader);
    return res.user || null;
  } catch {
    return null;
  }
}

export async function serverUpdatePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<{ success: boolean; token?: string; error: string | null }> {
  if (!userId || !currentPassword || !String(currentPassword).trim()) {
    return { success: false, error: "Current password is required" };
  }
  if (!newPassword || String(newPassword).length < 6) {
    return { success: false, error: "Password must be at least 6 characters" };
  }

  try {
    const currentRes = await dbQuery("SELECT password_hash FROM users WHERE id = ? LIMIT 1", [userId]);
    const storedHash = currentRes.rows?.[0]?.password_hash || "";
    if (!storedHash) {
      return { success: false, error: "Account has no usable password set. Contact support for recovery." };
    }
    const isCurrentValid = await verifyPassword(String(currentPassword), storedHash);
    if (!isCurrentValid) {
      return { success: false, error: "Current password is incorrect" };
    }

    const passwordHash = await hashPassword(newPassword);
    await dbQuery(
      "UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?",
      [passwordHash, userId]
    );
    await dbQuery(
      "UPDATE login_sessions SET status = 'offline', logout_time = NOW() WHERE student_id = ? AND status = 'online'",
      [userId]
    ).catch(() => {});
    const res = await dbQuery(
      `SELECT u.id, u.email, u.full_name, u.raw_user_meta_data, u.token_version, u.created_at, u.updated_at, r.role
       FROM users u
       LEFT JOIN user_roles r ON r.user_id = u.id
       WHERE u.id = ?
       ORDER BY ${ROLE_PRIORITY_SQL} ASC
       LIMIT 1`,
      [userId]
    );
    let token: string | undefined;
    if (res.rows && res.rows[0]) {
      const row = res.rows[0];
      const isSoleAdmin = String(row.email).toLowerCase().trim() === "hariharan@skyrovix.com";
      const dbRole = String(row.role || "user").toLowerCase();
      row.role = isSoleAdmin
        ? "admin"
        : dbRole === "super_admin"
        ? "admin"
        : ADMIN_PANEL_ROLES.has(dbRole)
        ? dbRole
        : "user";
      token = generateToken(rowToUser(row));
    }
    return { success: true, token, error: null };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to update password" };
  }
}
