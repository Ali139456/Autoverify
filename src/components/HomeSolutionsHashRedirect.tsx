"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  parseSolutionTabFromHash,
  solutionPagePath,
} from "@/content/solutions-hub";

/** Legacy homepage `/#solutions-*` → dedicated Solutions pages. */
export function HomeSolutionsHashRedirect() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (pathname !== "/") return;
    const tab = parseSolutionTabFromHash(window.location.hash);
    if (tab) {
      router.replace(solutionPagePath(tab));
    }
  }, [pathname, router]);

  return null;
}