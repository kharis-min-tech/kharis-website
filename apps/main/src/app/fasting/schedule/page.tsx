import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FastingExperience } from "@/components/fasting/FastingExperience";
import { fetchSiteContents } from "@/lib/site-contents";
import { fetchSiteDocuments } from "@/lib/site-documents";
import { DEFAULT_FASTING_SETTINGS } from "../../../../../../shared/fasting";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Fasting Schedule · Kharis Church",
  description: "1st - 21st June 2026 corporate fasting schedule and booklet download.",
};

export default async function FastingSchedulePage() {
  const [contents, documents] = await Promise.all([
    fetchSiteContents("kharis"),
    fetchSiteDocuments(),
  ]);
  if (contents.fasting && !contents.fasting.isEnabled) {
    redirect("/");
  }
  const stored = contents.fasting ?? DEFAULT_FASTING_SETTINGS;
  const fallbackPdf = documents.fasting.booklet.url || documents.fasting.schedule.url || "";
  return (
    <FastingExperience
      page="schedule"
      schedule={{
        ...stored,
        pdfUrl: stored.pdfUrl || fallbackPdf,
      }}
    />
  );
}
