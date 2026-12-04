/** While coming soon (no preview cookie): customer-facing inspection flows stay reachable. */
const PUBLIC_PATHS: string[] = ["/vehicleinspections"];

const LIVE_HOSTS = new Set(["autoverifi.com.au", "www.autoverifi.com.au"]);

export function normalizeHost(host: string | null | undefined): string | null {
  if (!host) return null;
  return host.toLowerCase().split(":")[0];
}

export function isLiveProductionHost(host: string | null | undefined): boolean {
  const normalized = normalizeHost(host);
  return normalized !== null && LIVE_HOSTS.has(normalized);
}

/**
 * Live domain stays on Coming Soon until NEXT_PUBLIC_SITE_LAUNCHED=true.
 * Preview access (/preview password) still unlocks the full site for review.
 */
export function isComingSoonMode(host?: string | null): boolean {
  if (process.env.NEXT_PUBLIC_SITE_LAUNCHED === "true") {
    return false;
  }

  if (isLiveProductionHost(host)) {
    return true;
  }

  return process.env.NEXT_PUBLIC_COMING_SOON !== "false";
}

/** Valid preview cookie unlocks the full site (including on the live domain). */
export function grantsPreviewBypass(
  _host: string | null | undefined,
  hasPreviewCookie: boolean,
): boolean {
  return hasPreviewCookie;
}

export function shouldShowComingSoonPage(
  host: string | null | undefined,
  hasPreviewCookie: boolean,
): boolean {
  if (!isComingSoonMode(host)) {
    return false;
  }

  return !grantsPreviewBypass(host, hasPreviewCookie);
}

/** Paid reports, capture, and PDF/photo APIs stay reachable while the marketing site is gated. */
function isCustomerJourneyPath(pathname: string): boolean {
  return (
    pathname.startsWith("/report/") ||
    pathname.startsWith("/inspect/") ||
    pathname.startsWith("/inspections/") ||
    pathname.startsWith("/api/report/") ||
    pathname.startsWith("/api/inspections/") ||
    pathname === "/checkout/success"
  );
}

export function isPublicWhileComingSoon(pathname: string): boolean {
  if (isCustomerJourneyPath(pathname)) {
    return true;
  }

  if (
    PUBLIC_PATHS.some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    )
  ) {
    return true;
  }

  if (
    pathname.startsWith("/api/webhooks/") ||
    pathname.startsWith("/api/cron/") ||
    pathname.startsWith("/api/health/") ||
    pathname === "/api/checkout" ||
    pathname === "/api/promo/validate"
  ) {
    return true;
  }

  if (pathname === "/preview" || pathname.startsWith("/api/preview/")) {
    return true;
  }

  if (pathname === "/admin" || pathname.startsWith("/api/admin/")) {
    return true;
  }

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/logo/") ||
    pathname === "/icon.png" ||
    pathname === "/sitemap.xml" ||
    pathname === "/robots.txt"
  ) {
    return true;
  }

  if (/\.(png|webp|jpe?g|svg|ico|txt|xml|woff2?)$/i.test(pathname)) {
    return true;
  }

  return false;
}
