import { redirect } from "next/navigation";
import { fetchSiteContents } from "@/lib/site-contents";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function FastingIndexPage() {
  const contents = await fetchSiteContents("kharis");
  if (contents.fasting && !contents.fasting.isEnabled) {
    redirect("/");
  }
  redirect("/fasting/schedule");
}
