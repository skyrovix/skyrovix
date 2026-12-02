export const ADSENSE_CLIENT_ID = "ca-pub-5755024838228586";

const SINGLE_SEGMENT_REGEX = /^\/[^/]+$/;

/**
 * Determines whether a given pathname is a public, content-rich educational route
 * eligible to load Google AdSense scripts under AdSense Programme Policies.
 *
 * Uses a strict allowlist so AdSense Auto Ads NEVER load on:
 * - Legal, policy, or contact screens (/privacy, /terms, /refund, /contact)
 * - Utility lookup/tool screens (/verify, /verify-certificate, /verify/*)
 * - Authentication, password recovery, checkout/payment, admin, or student dashboards
 * - Interactive workspaces, quiz runners, submission forms, redirects, or 404/error screens
 */
export function isAdSenseAllowedPath(pathname: string): boolean {
  const path = (pathname || "/").toLowerCase().replace(/\/+$/, "") || "/";

  // 1. Core editorial & platform landing pages
  if (path === "/" || path === "/about" || path === "/founder") {
    return true;
  }

  // 2. Virtual internship catalog & domain curriculum guides (/internship, /internship/<slug>)
  if (path === "/internship" || (path.startsWith("/internship/") && SINGLE_SEGMENT_REGEX.test(path.slice("/internship".length)))) {
    return true;
  }

  // 3. Interactive coding courses catalog (/courses) & public syllabus detail pages (/courses/<slug>/details)
  if (path === "/courses") {
    return true;
  }
  if (path.startsWith("/courses/") && path.endsWith("/details")) {
    const slugPart = path.slice("/courses/".length, -"/details".length);
    return Boolean(slugPart && !slugPart.includes("/"));
  }

  // 4. Real-world project challenges catalog (/projects) & specification pages (/projects/<id>)
  if (path === "/projects") {
    return true;
  }
  if (path.startsWith("/projects/")) {
    const rest = path.slice("/projects/".length);
    return Boolean(rest && !rest.includes("/") && rest !== "submit");
  }

  return false;
}
