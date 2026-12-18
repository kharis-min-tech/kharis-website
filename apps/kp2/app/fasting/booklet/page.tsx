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
  title: "Fasting Booklet · KP2",
  description: "Read and download the corporate fasting schedule booklet.",
};

export default async function KpFastingBookletPage() {
  const [contents, documents] = await Promise.all([fetchSiteContents("kp2"), fetchSiteDocuments()]);
  const resolved = resolveFastingSettings(contents.fasting, kharisApiConfigured);
  if (!resolved.isEnabled) {
    redirect("/");
  }
  const fallbackPdf = documents.fasting.booklet.url || documents.fasting.schedule.url || "";
  return (
    <KpFastingExperience
      page="booklet"
      schedule={{
        ...resolved,
        pdfUrl: resolved.pdfUrl || fallbackPdf,
      }}
    />
  );
}
