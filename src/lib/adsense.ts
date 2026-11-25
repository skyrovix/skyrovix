export const ADSENSE_CLIENT_ID = "ca-pub-5755024838228586";

/**
 * Determines whether a given pathname is a public, content-rich publisher route
 * eligible to load Google AdSense scripts under AdSense Programme Policies.
 *
 * Explicitly excludes authentication, password reset, admin panels, authenticated
 * dashboards, payment checkout/status, utility verification forms, and workspaces.
 */
export function isAdSenseAllowedPath(pathname: string): boolean {
  const path = (pathname || "/").toLowerCase().replace(/\/+$/, "") || "/";

  const blockedPrefixes = [
    "/auth",
    "/forgot-password",
    "/reset-password",
    "/admin",
    "/dashboard",
    "/review",
    "/payment",
    "/verify",
    "/domains",
    "/internships",
    "/api",
  ];

  if (blockedPrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) {
    return false;
  }

  // Exclude authenticated-only course workspace (/courses/<slug>) & quiz (/courses/<slug>/quiz)
  // while keeping public catalog (/courses) and syllabus detail pages (/courses/<slug>/details).
  if (path.startsWith("/courses/")) {
    return path.endsWith("/details");
  }

  // Exclude authenticated project submission form (/projects/<id>/submit)
  if (path.startsWith("/projects/") && path.endsWith("/submit")) {
    return false;
  }

  return true;
}
