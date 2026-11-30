"use client";

import { useEffect, useState } from "react";
import { HomeSolutionsSection } from "@/components/HomeSolutionsSection";
import {
  isSolutionTab,
  parseSolutionTabFromHash,
  type SolutionTab,
} from "@/content/solutions-hub";

function shouldShowSolutions(initialTab?: SolutionTab): boolean {
  if (initialTab) return true;
  if (typeof window === "undefined") return false;
  if (parseSolutionTabFromHash(window.location.hash)) return true;
  const query = new URLSearchParams(window.location.search).get("solutions");
  return Boolean(query && isSolutionTab(query));
}

/** Renders Solutions on the homepage only when opened via nav (?solutions= or #solutions-*). */
export function HomeSolutionsOnDemand({
  initialTab,
}: {
  initialTab?: SolutionTab;
}) {
  const [visible, setVisible] = useState(() => shouldShowSolutions(initialTab));

  useEffect(() => {
    const sync = () => setVisible(shouldShowSolutions(initialTab));
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [initialTab]);

  if (!visible) return null;

  return <HomeSolutionsSection initialTab={initialTab} />;
}