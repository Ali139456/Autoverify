import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HomeSolutionsSection } from "@/components/HomeSolutionsSection";
import {
  isSolutionTab,
  solutionTabMeta,
  type SolutionTab,
} from "@/content/solutions-hub";

type PageProps = {
  params: Promise<{ tab: string }>;
};

export function generateStaticParams() {
  return (
    ["consumer", "business", "integrations"] as const
  ).map((tab) => ({ tab }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { tab } = await params;
  if (!isSolutionTab(tab)) {
    return { title: "Solutions | Auto Verifi" };
  }
  const meta = solutionTabMeta(tab);
  return {
    title: `${meta.title} — Solutions | Auto Verifi`,
    description: meta.description,
  };
}

export default async function SolutionsTabPage({ params }: PageProps) {
  const { tab } = await params;
  if (!isSolutionTab(tab)) {
    notFound();
  }
  return <HomeSolutionsSection initialTab={tab as SolutionTab} />;
}