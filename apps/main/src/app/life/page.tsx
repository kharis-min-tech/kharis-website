import { LifeGallery } from "@/components/LifeGallery";
import { liveLifeActivities } from "@/lib/life-activity-media";
import { fetchSiteContents } from "@/lib/site-contents";
import { fetchSiteDocuments } from "@/lib/site-documents";

export default async function LifePage() {
  const [documents, contents] = await Promise.all([fetchSiteDocuments(), fetchSiteContents()]);

  /* Studio edits the photographs; the list still decides which activities
     exist and in what order. Slots are matched on slug, so hiding one or
     turning a season on cannot shuffle anybody else's pictures. An activity
     that was waiting on its photography goes live as soon as Studio has the
     photograph, which is why the media is laid on before the list is filtered. */
  const activities = liveLifeActivities(contents);

  /* Whichever of the two fasting documents have been published. There used
     to be a second shape of this for `?open=fasting`, a reader sheet that
     opened over the page. Nothing linked to it once /life/fasting went, so
     the gallery sheet is the only place these are offered now. */
  const fasting = [documents.fasting.booklet, documents.fasting.schedule].flatMap((document) =>
    document.url ? [{ title: document.title, url: document.url }] : [],
  );

  return <LifeGallery activities={activities} fastingDownloads={fasting} />;
}
