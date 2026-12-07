/**
 * The series hung in the Kharis Life gallery.
 *
 * The gallery is a way of looking at `life-activities.ts`, not a second copy
 * of it. Everything here derives from `activeLifeActivities()`: the titles,
 * the copy, the cadence, the pictures and the destinations all come from
 * that one source, so an activity that is renamed, hidden or taken out of
 * season changes the gallery without anything here being touched.
 *
 * WHY NINE
 * --------
 * Nine works is what the corridor is built around - enough that there is
 * always something ahead of you and something receding behind, few enough
 * that each one is a real place rather than wallpaper. The list view still
 * shows every active activity; the nine are the featured series, not the
 * whole church.
 *
 * FEATURED, AND WHAT HAPPENS WHEN ONE IS NOT ACTIVE
 * -------------------------------------------------
 * `FEATURED` names the nine we want, in the order they appear round the
 * room. Any of them can go inactive - a `hidden` flag while its photography
 * is being shot, a `season` switched off - and the wall must not be left
 * empty. `galleryWorks()` therefore drops an inactive entry and pulls up the
 * next active activity that is not already hanging, in list order, so the
 * corridor always has nine distinct works without this file needing to be
 * edited every time a flag moves.
 */

import {
  activeLifeActivities,
  type LifeActivity,
  type LifeActivitySlug,
} from "@/lib/life-activities";

export const LIFE_GALLERY_WIDE_QUERY = "(min-width: 1024px) and (hover: hover) and (pointer: fine)";

/** How many works hang in the corridor before the series repeats. */
export const GALLERY_SIZE = 9;

/**
 * The nine, in the order they are passed walking forward. Chosen to alternate
 * the quiet and the loud - a baptism, then a living room, then a man alone on
 * the steps - rather than to group the spiritual and the social, which is not
 * how this church thinks about either.
 */
const FEATURED: LifeActivitySlug[] = [
  "baptism",
  "k-group",
  "fasting",
  "departments",
  "jesus-campaign",
  "let-the-bible-speak-conference",
  "family-fun-day",
  "sports-day",
  "singles-seminar",
];

/**
 * Where a work sends you on to, for the few that send you anywhere.
 *
 * Every activity used to carry one of these, and every one of them that had
 * nowhere real to go fell through to the contact page: "Ask us about
 * baptism", "Ask us about fasting", "Get involved", "Find out more". Twelve
 * activities, twelve buttons, one destination. A call to action on a page
 * where everything calls you to act is not a call to action, it is a
 * footer, and asking somebody to email the church before they have finished
 * looking at a photograph is asking for the wrong thing at the wrong time.
 *
 * So this is now as-and-when: an activity gets a link when there is a real
 * page at the other end of it, and nothing at all otherwise. Three qualify.
 * Whatever is here is drawn as a link, never a button - see
 * `ActivityDetail`.
 */
const ACTIONS: Partial<Record<LifeActivitySlug, { label: string; href: string }>> = {
  /* Contact, not a write-up: finding a group is a conversation with a
     branch, and /life/k-group has been deleted. */
  "k-group": { label: "Find a K-Group near you", href: "/contact" },
  departments: { label: "Find your department", href: "/life/departments" },
  "let-the-bible-speak-conference": { label: "Find out more", href: "https://ltbsc.com" },
};

export type GalleryAction = {
  label: string;
  href: string;
  /** Off this site, so it opens in a tab of its own. */
  external: boolean;
};

export type GalleryWork = {
  activity: LifeActivity;
  /** The one line printed under the picture, on the wall and in the list. */
  caption: string;
  /** Where this one sends you on to, or null - which is the common case. */
  action: GalleryAction | null;
};

/**
 * The longest a wall label can be before it stops being readable at the size
 * it is actually drawn. Blurbs over this fall back to the cadence, which is
 * written short by design ("Weekly", "Every summer") and is just as useful a
 * thing to know while walking past.
 */
const LABEL_MAX = 52;

/** The short line under a work: its blurb where that fits, its cadence where it does not. */
export function workCaption(activity: LifeActivity): string {
  if (activity.blurb.length <= LABEL_MAX) return activity.blurb;
  if (activity.cadence.length <= LABEL_MAX) return activity.cadence;
  const clipped = activity.blurb.slice(0, LABEL_MAX);
  return `${clipped.slice(0, clipped.lastIndexOf(" "))}…`;
}

/**
 * An activity's own `href` still wins where it has one, so putting a real
 * destination on an activity is enough to give it a link without touching
 * this file. What there is no longer is a fallback: no destination, no
 * link.
 */
export function workAction(activity: LifeActivity): GalleryAction | null {
  const named = ACTIONS[activity.slug];
  const href = activity.href ?? named?.href;
  if (!href) return null;
  return { label: named?.label ?? "Find out more", href, external: /^https?:/i.test(href) };
}

function toWork(activity: LifeActivity): GalleryWork {
  return { activity, caption: workCaption(activity), action: workAction(activity) };
}

/**
 * The featured series, resolved against whatever is active right now. Always
 * at most `GALLERY_SIZE` works, and fewer only if the church genuinely has
 * fewer active activities than that.
 */
export function galleryWorks(active: LifeActivity[] = activeLifeActivities()): GalleryWork[] {
  const bySlug = new Map(active.map((a) => [a.slug, a]));
  const taken = new Set<LifeActivitySlug>();
  const works: LifeActivity[] = [];

  for (const slug of FEATURED) {
    const activity = bySlug.get(slug);
    if (!activity) continue;
    taken.add(slug);
    works.push(activity);
  }

  /* A featured activity that is hidden or out of season leaves a gap. The
     next active activity nobody is using fills it, so the corridor is never
     short of a wall and never hangs the same work twice. */
  for (const activity of active) {
    if (works.length >= GALLERY_SIZE) break;
    if (taken.has(activity.slug)) continue;
    taken.add(activity.slug);
    works.push(activity);
  }

  return works.slice(0, GALLERY_SIZE).map(toWork);
}

/** Every active activity as a work, for the list view. */
export function allWorks(active: LifeActivity[] = activeLifeActivities()): GalleryWork[] {
  return active.map(toWork);
}

/** The three activities after this one, wrapping, for "Keep exploring". */
export function nearbyWorks(slug: LifeActivitySlug, works: GalleryWork[], count = 3) {
  const index = works.findIndex((w) => w.activity.slug === slug);
  if (index < 0) return works.slice(0, count);
  return Array.from({ length: Math.min(count, works.length - 1) }, (_, i) => {
    return works[(index + i + 1) % works.length];
  });
}
