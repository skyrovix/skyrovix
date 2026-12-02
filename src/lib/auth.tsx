import { useEffect, useState, useCallback } from "react";
import { supabase, type User } from "@/lib/db-client";

export type Role = "super_admin" | "admin" | "mentor" | "finance_admin" | "support" | "user" | null;
export const ADMIN_PANEL_ROLES = new Set<string>(["super_admin", "admin", "mentor", "finance_admin", "support"]);

function normalizeRole(rawRole: unknown, email?: string | null): Exclude<Role, null> {
  if ((email || "").trim().toLowerCase() === "hariharan@skyrovix.com") {
    return "admin";
  }
  const r = String(rawRole || "user").trim().toLowerCase();
  if (ADMIN_PANEL_ROLES.has(r)) {
    return r as Exclude<Role, null>;
  }
  return "user";
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadRole = useCallback(async (u: User) => {
    setRole(normalizeRole(u.app_metadata?.role || u.role, u.email));
  }, []);

  useEffect(() => {
    let cancelled = false;

    // Quick hydrate from cached session storage after initial mount, then verify/upgrade HttpOnly cookie
    try {
      const s = localStorage.getItem("skyrovix_auth_session");
      if (s) {
        const parsed = JSON.parse(s);
        if (parsed.user && !cancelled) {
          setUser(parsed.user);
          setRole(normalizeRole(parsed.user.app_metadata?.role || parsed.user.role, parsed.user.email));
          setLoading(false);
        }
        if (parsed.access_token) {
          supabase.auth.getUser(parsed.access_token).then(({ data }) => {
            if (cancelled) return;
            if (!data?.user) {
              setUser(null);
              setRole(null);
            } else {
              setUser(data.user);
              loadRole(data.user);
            }
          }).catch(() => {});
        }
      }
    } catch {
      // ignore
    }

    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      const u = data.session?.user ?? null;
      setUser(u);
      if (u) loadRole(u);
      else setRole(null);
      setLoading(false);
    }).catch(() => {
      if (!cancelled) setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) loadRole(u);
      else setRole(null);
      setLoading(false);
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [loadRole]);

  return { user, role, loading, isAdmin: Boolean(role && ADMIN_PANEL_ROLES.has(role)) };
}
