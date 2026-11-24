import type { Metadata } from "next";
import { Suspense } from "react";
import { AboutPageSwitch } from "@/components/AboutPageSwitch";
import { SiteFooter } from "@/components/SiteFooter";
import { DEFAULT_PHOTO } from "@/components/AboutBook";
import { fetchSiteContents, listSlot, mediaOrFallback, singleSlot } from "@/lib/site-contents";
import { localImage } from "@/lib/local-image";

export const metadata: Metadata = {
  title: "About | Kharis Church",
  description:
    "Discover the meaning of Kharis, our Statement of Faith, mission, vision, and Pastors David and Awo Antwi.",
};

/**
 * The About page is the book, and the book's photographs are its plates and
 * insets. The slots are named for the job each picture does on the page
 * rather than for what is in it, which is how `AboutBook` names them too.
 *
 * A slot left empty in Studio falls through to the curated default the book
 * carries, so nothing on the live page changes until an editor saves one.
 */
export default async function AboutPage() {
  const contents = await fetchSiteContents("kharis");
  const plate = (sectionId: keyof typeof DEFAULT_PHOTO) =>
    mediaOrFallback(singleSlot(contents, "about", sectionId), DEFAULT_PHOTO[sectionId]);

  return (
    <main className="bg-bg text-fg">
      <Suspense fallback={null}>
        <AboutPageSwitch
          photos={{
            cover: plate("cover"),
            grace: plate("grace"),
            bible: plate("bible"),
            mission: plate("mission"),
            visionFamily: plate("visionFamily"),
            vision: plate("vision"),
            together: plate("together"),
          }}
          /* One entry per pastor, in leadership order. An empty entry keeps
             the portrait that lib/about-content.ts carries. */
          portraits={listSlot(contents, "about", "pastorPortraits").map((item) =>
            localImage(item.url, ""),
          )}
        />
      </Suspense>
      <SiteFooter />
    </main>
  );
}
