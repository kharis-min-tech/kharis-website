import { LifeExperience } from "@/components/LifeExperience";
import { LifeGallery } from "@/components/LifeGallery";
import { activeLifeActivities } from "@/lib/life-activities";
import { withStudioMedia } from "@/lib/life-activity-media";
import { fetchSiteContents } from "@/lib/site-contents";
import { fetchSiteDocuments } from "@/lib/site-documents";

export default async function LifePage() {
  const [documents, contents] = await Promise.all([fetchSiteDocuments(), fetchSiteContents()]);

  /* Studio edits the photographs; the list still decides which activities
     exist and in what order. Slots are matched on slug, so hiding one or
     turning a season on cannot shuffle anybody else's pictures. */
  const activities = withStudioMedia(activeLifeActivities(), contents);

  /* Two shapes of the same two documents. The gallery sheet lists whichever
     of them have been published; LifeExperience's older sheet, which still
     answers the `?open=fasting` links from /life/fasting and from the Life
     detail pages, wants them named. */
  const fasting = [documents.fasting.booklet, documents.fasting.schedule].flatMap((document) =>
    document.url ? [{ title: document.title, url: document.url }] : [],
  );
  const fastingDownloads = {
    booklet: documents.fasting.booklet.url
      ? { title: documents.fasting.booklet.title, url: documents.fasting.booklet.url }
      : undefined,
    schedule: documents.fasting.schedule.url
      ? { title: documents.fasting.schedule.title, url: documents.fasting.schedule.url }
      : undefined,
  };

  return (
    <>
      <LifeGallery activities={activities} fastingDownloads={fasting} />
      <LifeExperience fastingDownloads={fastingDownloads} />
    </>
  );
}
