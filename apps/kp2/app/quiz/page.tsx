import Page from "@/components/pages/quiz";
import { pageMeta } from "@/lib/seo";
import { QUIZ_HERO_IMAGES } from "@/data/quiz";
import { fetchSiteContents, listSlot, mediaOrFallback, singleSlot } from "@/lib/site-contents";

export const revalidate = 60;

export const metadata = pageMeta({
  title: "Department Discovery Quiz",
  description:
    "Take the quiz and discover where you fit in ministry across our Kharis Phase 2 departments.",
  path: "/quiz",
});

export default async function Quiz() {
  const contents = await fetchSiteContents("kp2");
  const items = listSlot(contents, "quiz", "heroPhotos");
  const heroImages = QUIZ_HERO_IMAGES.map((image, index) => ({
    src: items[index]?.url || image.src,
    alt: items[index]?.alt || image.alt,
  }));
  const childrensIllustration = mediaOrFallback(
    singleSlot(contents, "quiz", "childrensIllustration"),
    "https://images.kharis.org/site-images/kp2/43bd4a0c466fb815/illustrations/childrens-ministry-v2.webp",
  );
  return <Page heroImages={heroImages} childrensIllustration={childrensIllustration} />;
}
