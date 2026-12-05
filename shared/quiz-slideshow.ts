/**
 * The photographs that crossfade behind the quiz heading.
 *
 * Shared because Content Studio seeds its Quiz slideshow from this list, so
 * the panel shows the pictures the page is actually running. It lives apart
 * from data/quiz.ts, which is a hundred kilobytes of questions and
 * translations that Studio has no business importing.
 *
 * Add, remove or reorder slides here and the slideshow follows; an editor
 * can do the same in Studio without a deploy. `position` is a crop hint for
 * these curated frames - a photograph an editor supplies is centred, since
 * there is nowhere in the panel to express a crop yet.
 */
export type QuizSlide = {
  src: string;
  alt: string;
  /** CSS object-position, so faces stay in frame when the photo is cropped. */
  position: string;
};

/** Hero slideshow behind the quiz heading. Add more slides here and they crossfade automatically. */
export const QUIZ_SLIDESHOW_IMAGES: readonly QuizSlide[] = [
  {
    src: "https://images.kharis.org/site-images/main/8ba0f1a441d665f4/quiz/choir-vocalists-worship.jpg",
    alt: "Kharis choir vocalists worshipping on stage with hands raised",
    position: "50% 60%",
  },
  {
    src: "https://images.kharis.org/site-images/main/f00cff6ad823a37b/quiz/outreach-we-preach-christ.jpg",
    alt: "Kharis members smiling in yellow We Preach Christ shirts during street outreach",
    position: "50% 35%",
  },
  {
    src: "https://images.kharis.org/site-images/main/5a71e7a0ea6516d4/quiz/sound-mixing-desk.jpg",
    alt: "Digital sound mixing console glowing in blue during a Kharis service",
    position: "50% 50%",
  },
  {
    src: "https://images.kharis.org/site-images/main/345cd8d96886f095/quiz/jesus-campaign-praise.jpg",
    alt: "Kharis members praising joyfully outdoors during the Jesus Campaign",
    position: "50% 30%",
  },
  {
    src: "https://images.kharis.org/site-images/main/0def4ca1161934cd/quiz/bible-study-tablet.jpg",
    alt: "Member taking Bible study notes on a tablet alongside an open Bible",
    position: "50% 50%",
  },
  {
    src: "https://images.kharis.org/site-images/main/c67b1dd6174ff4e0/quiz/jesus-campaign-outreach.jpg",
    alt: "Kharis members in yellow Jesus Campaign shirts talking with a man on the street",
    position: "50% 32%",
  },
  {
    src: "https://images.kharis.org/site-images/main/dad1464b6865bcc0/quiz/worship-guitarist.jpg",
    alt: "Musician playing electric guitar with headphones during worship",
    position: "50% 20%",
  },
  {
    src: "https://images.kharis.org/site-images/main/e35a1ea3937c6bee/quiz/outreach-crowd-celebration.jpg",
    alt: "Outreach team celebrating together in yellow Jesus Campaign shirts",
    position: "50% 30%",
  },
  {
    src: "https://images.kharis.org/site-images/main/6bbc3f0d433879f8/quiz/media-camera-rig.jpg",
    alt: "Cinema camera rig capturing the congregation during worship",
    position: "50% 48%",
  },
];
