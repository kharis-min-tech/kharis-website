import { redirect } from "next/navigation";
import { fetchSiteContents } from "@/lib/site-contents";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function KpFastingIndexPage() {
  const contents = await fetchSiteContents("kp2");
  if (contents.fasting && !contents.fasting.isEnabled) {
    redirect("/");
  }
  redirect("/fasting/schedule");
}
