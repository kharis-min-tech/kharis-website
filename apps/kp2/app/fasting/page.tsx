import { redirect } from "next/navigation";
import { kharisApiConfigured } from "@/lib/kharis-api";
import { fetchSiteContents } from "@/lib/site-contents";
import { resolveFastingSettings } from "../../../../shared/fasting";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function KpFastingIndexPage() {
  const contents = await fetchSiteContents("kp2");
  const resolved = resolveFastingSettings(contents.fasting, kharisApiConfigured);
  if (!resolved.isEnabled) {
    redirect("/");
  }
  redirect("/fasting/schedule");
}
