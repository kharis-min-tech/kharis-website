import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KpFastingExperience } from "@/components/fasting/KpFastingExperience";
import { fetchSiteContents } from "@/lib/site-contents";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Fasting Guide · KP2",
  description: "Six step guide to your fast — ways to fast effectively.",
};

export default async function KpFastingGuidePage() {
  const contents = await fetchSiteContents("kp2");
  if (contents.fasting && !contents.fasting.isEnabled) {
    redirect("/");
  }
  return <KpFastingExperience page="guide" />;
}
