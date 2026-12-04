import {
  parseSolutionTabFromHash,
  parseSolutionTabFromPathname,
  solutionPagePath,
  type SolutionTab,
} from "@/content/solutions-hub";

export function scrollToSolutionsSection(behavior: ScrollBehavior = "smooth") {
  const el = document.getElementById("solutions");
  if (!el) return;
  el.scrollIntoView({ behavior, block: "start" });
}

/** @deprecated Prefer `Link` to `/solutions/{tab}`. Kept for any legacy callers. */
export function navigateToSolutionsTab(tab: SolutionTab) {
  window.location.assign(solutionPagePath(tab));
}

/** Returns false so Next.js `Link` handles `/solutions/*` navigation. */
export function navigateToSolutionsNavHref(href: string, pathname: string): boolean {
  void parseSolutionTabFromHash(href.replace(/^\//, ""));
  void pathname;
  if (href.startsWith("/solutions/")) {
    return false;
  }
  return false;
}

export function isSolutionsPath(pathname: string): boolean {
  return parseSolutionTabFromPathname(pathname) !== null;
}