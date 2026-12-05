import type { Metadata } from "next";
import { QuizExperience } from "@/components/QuizExperience";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { QUIZ_SLIDESHOW_IMAGES } from "@/data/quiz";
import { fetchSiteContents, listSlot } from "@/lib/site-contents";

export const metadata: Metadata = {
  title: "Department Discovery Quiz | Kharis Church",
  description:
    "Take the quiz and discover which ministry department fits your unique gifts, passions, and availability.",
};

export default async function QuizPage() {
  const contents = await fetchSiteContents("kharis");

  /* Studio replaces the whole slideshow when an editor saves one, the way
     the home hero works - it is a pool that crossfades, not a set of fixed
     places. A photograph an editor supplies is centred, because the panel
     has nowhere to express the crop the curated frames carry. */
  const saved = listSlot(contents, "quiz", "slideshow").filter((item) => item.url.trim());
  const slides = saved.length
    ? saved.map((item) => ({ src: item.url, alt: item.alt, position: "50% 50%" }))
    : QUIZ_SLIDESHOW_IMAGES;

  return (
    <main className="site-page text-fg">
      <SiteHeader />
      <QuizExperience slides={slides} />
      <SiteFooter />
    </main>
  );
}
