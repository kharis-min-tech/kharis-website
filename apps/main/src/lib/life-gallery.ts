/**
 * The series hung in the Kharis Life gallery.
 *
 * The gallery is a way of looking at `life-activities.ts`, not a second copy
 * of it. Everything here derives from `activeLifeActivities()`: the titles,
 * the copy, the cadence, the pictures and the destinations all come from
 * that one source, so an activity that is renamed, hidden or taken out of
 * season changes the gallery without anything here being touched.
 *
 * THE RAIL HANGS EVERYTHING
 * -------------------------
 * The corridor used to carry a featured nine, with the list view showing the
 * rest. Two views of one page that disagreed about what was on it is a thing
 * to explain rather than a thing to look at, and an activity that was good
 * enough to be on Life was good enough to be on the wall. So the rail now
 * hangs every active activity, and GALLERY and LIST are the same set seen two
 * ways. The rail loops, so its length is how long you walk before a
 * photograph comes round again, not how much fits.
 *
 * ORDER, AND WHAT HAPPENS WHEN ONE IS NOT ACTIVE
 * ----------------------------------------------
 * `OPENING` is the order the first stretch of the corridor is hung in,
 * chosen to alternate the quiet and the loud - a baptism, then a living
 * room, then a man alone on the steps - rather than to group the spiritual
 * and the social, which is not how this church thinks about either. Anything
 * not named there follows it in list order, so adding an activity needs no
 * edit here. Any of the named ones can go inactive - a `hidden` flag while
 * its photography is being shot, a `season` switched off - and it simply
 * does not hang; the ones after it close up.
 */

import {
  activeLifeActivities,
  type LifeActivity,
  type LifeActivitySlug,
} from "@/lib/life-activities";

export const LIFE_GALLERY_WIDE_QUERY = "(min-width: 1024px) and (hover: hover) and (pointer: fine)";

/**
 * The order the corridor opens in, as far as it goes. Everything active that
 * is not named here hangs after it, in list order, so this is a running order
 * rather than a guest list: leaving an activity out of it changes where it
 * hangs, never whether it does.
 */
const OPENING: LifeActivitySlug[] = [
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
 * Every active activity, in the order the corridor hangs them.
 *
 * Same set as `allWorks`, different order: this one opens with `OPENING` and
 * the list view groups by value instead. Nothing is left off either, so a
 * visitor switching between the two views never loses sight of something.
 */
export function galleryWorks(active: LifeActivity[] = activeLifeActivities()): GalleryWork[] {
  const bySlug = new Map(active.map((a) => [a.slug, a]));
  const taken = new Set<LifeActivitySlug>();
  const works: LifeActivity[] = [];

  /* An activity named in OPENING that is hidden or out of season is not in
     `active` at all, so it is skipped here and the ones after it close up. */
  for (const slug of OPENING) {
    const activity = bySlug.get(slug);
    if (!activity) continue;
    taken.add(slug);
    works.push(activity);
  }

  for (const activity of active) {
    if (taken.has(activity.slug)) continue;
    taken.add(activity.slug);
    works.push(activity);
  }

  return works.map(toWork);
}

/** Every active activity as a work, in list order, for the list view. */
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
