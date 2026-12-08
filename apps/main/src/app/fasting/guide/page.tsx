import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FastingExperience } from "@/components/fasting/FastingExperience";
import { kharisApiConfigured } from "@/lib/kharis-api";
import { fetchSiteContents } from "@/lib/site-contents";
import { resolveFastingSettings } from "../../../../../../shared/fasting";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Fasting Guide · Kharis Church",
  description: "Six step guide to your fast — ways to fast effectively.",
};

export default async function FastingGuidePage() {
  const contents = await fetchSiteContents("kharis");
  const resolved = resolveFastingSettings(contents.fasting, kharisApiConfigured);
  if (!resolved.isEnabled) {
    redirect("/");
  }
  return <FastingExperience page="guide" />;
}
