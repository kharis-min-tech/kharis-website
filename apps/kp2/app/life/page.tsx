import Page from "@/components/pages/life";
import { getUpcomingEvents, type ChurchEvent } from "@/lib/events";
import { pageMeta } from "@/lib/seo";
import { fetchSiteContents } from "@/lib/site-contents";
import { lifeBookMedia } from "@/components/life-book/studio-media";

export const revalidate = 60;

export const metadata = pageMeta({
  title: "Life at Kharis Phase 2",
  description:
    "Life at Kharis Phase 2 goes beyond Sundays. We grow, serve, and build relationships in Christ together as a family.",
  path: "/life",
});

export default async function Life() {
  let events: ChurchEvent[] = [];
  try {
    events = await getUpcomingEvents();
  } catch {
    // The comic still reads without the diary.
  }
  const contents = await fetchSiteContents("kp2");
  return <Page events={events} media={lifeBookMedia(contents)} />;
}
