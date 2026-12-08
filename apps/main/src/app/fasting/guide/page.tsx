import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FastingExperience } from "@/components/fasting/FastingExperience";
import { fetchSiteContents } from "@/lib/site-contents";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Fasting Guide · Kharis Church",
  description: "Six step guide to your fast — ways to fast effectively.",
};

export default async function FastingGuidePage() {
  const contents = await fetchSiteContents("kharis");
  if (contents.fasting && !contents.fasting.isEnabled) {
    redirect("/");
  }
  return <FastingExperience page="guide" />;
}
