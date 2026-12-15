import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KpFastingExperience } from "@/components/fasting/KpFastingExperience";
import { kharisApiConfigured } from "@/lib/kharis-api";
import { fetchSiteContents } from "@/lib/site-contents";
import { fetchSiteDocuments } from "@/lib/site-documents";
import { resolveFastingSettings } from "../../../../../shared/fasting";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Fasting Schedule · KP2",
  description: "1st - 21st June 2026 corporate fasting schedule and booklet download.",
};

export default async function KpFastingSchedulePage() {
  const [contents, documents] = await Promise.all([fetchSiteContents("kp2"), fetchSiteDocuments()]);
  const resolved = resolveFastingSettings(contents.fasting, kharisApiConfigured);
  if (!resolved.isEnabled) {
    redirect("/");
  }
  const fallbackPdf = documents.fasting.booklet.url || documents.fasting.schedule.url || "";
  return (
    <KpFastingExperience
      page="schedule"
      schedule={{
        ...resolved,
        pdfUrl: resolved.pdfUrl || fallbackPdf,
      }}
    />
  );
}
