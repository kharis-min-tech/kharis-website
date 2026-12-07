/**
 * Kharis Life, as a gallery.
 *
 * A rail of the church's own photographs running away to a vanishing
 * point, and the same activities written out as collections you can read
 * instead. The gallery is a different way of showing what was already here;
 * it is not different content. Every word in it - "Step into life at
 * Kharis", the four values and their lines, the activity names and blurbs -
 * comes from where it came from before, which is `church-values.ts` and
 * `life-activities.ts`.
 *
 * TWO WAYS TO LOOK, ONE SET OF THINGS
 * -----------------------------------
 * GALLERY and LIST are the same activities: the rail carries the featured
 * series past you in the order they are hung, the list groups every one of
 * them under the value it belongs to. Neither is a fallback for the other
 * and neither is a different page - they are one component with a switch,
 * and the switch is in the same place in both.
 *
 * WHICH IS THE REAL PAGE
 * ----------------------
 * The list is. It is in the HTML the server sends whichever view is showing,
 * every row in it is a real button, and it is what a crawler reads, what a
 * screen reader announces, and what somebody who has asked for less motion
 * is shown. It has to be: the rail moves on its own and cannot be walked,
 * so holding still is the one thing it does not offer.
 *
 * DEEP LINKS
 * ----------
 * `?moment=<slug>` opens an activity straight away, and the address bar
 * follows whatever is open so a visitor can send somebody the thing they
 * were just looking at.
 *
 * The older `?open=` links are all gone now. They opened a separate reader
 * sheet, and the routes that fed them went one by one: `?open=k-group` when
 * that write-up was deleted, `?open=departments` when it became a redirect
 * to /life/departments, and `?open=fasting` with /life/fasting itself. This
 * sheet is the only one left.
 */
"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { CHURCH_VALUES } from "@/lib/church-values";
import { cdnImage } from "@/lib/image-cdn";
import type { LifeActivity, LifeActivitySlug } from "@/lib/life-activities";
import { allWorks, galleryWorks, LIFE_GALLERY_WIDE_QUERY } from "@/lib/life-gallery";
import { useMediaQuery } from "@/lib/use-media-query";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import { ActivityDetail, type FastingDocument } from "./life-gallery/ActivityDetail";
import "./life-gallery.css";

/**
 * Client-only: it measures itself and moves on a requestAnimationFrame
 * loop, so there is nothing useful to server-render. The list is
 * server-rendered and is what a crawler sees.
 */
const PerspectiveStage = dynamic(
  () => import("./life-gallery/PerspectiveStage").then((module) => module.PerspectiveStage),
  { ssr: false, loading: () => <div className="life-gallery__loading" aria-hidden /> },
);

/**
 * The collections: the four church values, the lines under them, and what
 * hangs in each.
 *
 * This is the page's own running order, and it is not the gallery's: the
 * rail carries nine works chosen to alternate the quiet and the loud, and this
 * groups every activity by what it is for. Both are views of one list.
 */
const programme = [
  {
    title: CHURCH_VALUES.christCentered,
    preview:
      "We follow Christ through the scriptures. We read it through, we live it out, and we pass it on",
    activities: ["let-the-bible-speak-conference", "baptism", "k-group"],
  },
  {
    title: CHURCH_VALUES.revivalSeeking,
    preview:
      "Seeking the face of God and the power of the Holy Spirit to transform this generation",
    activities: ["fasting", "jesus-campaign"],
  },
  {
    title: CHURCH_VALUES.peopleDeveloping,
    preview: "Developing and equipping people to serve in the church and lead in the world",
    activities: [
      "careers-fair",
      "ai-in-the-workplace",
      "departments",
      "seminars",
      "innovation-project",
    ],
  },
  {
    title: CHURCH_VALUES.purposeDriven,
    preview:
      "Enabling people to live holistically purposeful lives whilst having fun along the way",
    activities: [
      "cook-along",
      "christmas-jumper",
      "sports-day",
      "football-tournament",
      "family-fun-day",
      "singles-seminar",
    ],
  },
] satisfies {
  title: string;
  preview: string;
  activities: LifeActivitySlug[];
}[];

const programmeSlugs = new Set<LifeActivitySlug>(
  programme.flatMap((chapter) => chapter.activities),
);

/**
 * The widths a pane is actually drawn at, and the square crop it is drawn
 * in.
 *
 * `cdnSrcSet` cannot do this one: a `cover` fit needs both sides to know
 * what box it is cropping to, and one fixed height across every candidate
 * width would crop a different shape at each of them. So the height tracks
 * the width here, and every candidate is a square.
 */
const PANE_WIDTHS = [240, 320, 480, 640] as const;

const paneSrcSet = (src: string) =>
  PANE_WIDTHS.map((w) => `${cdnImage(src, { width: w, height: w, fit: "cover" })} ${w}w`).join(
    ", ",
  );

export type LifeGalleryProps = {
  /** Every active activity, resolved on the server. */
  activities: LifeActivity[];
  /** The fasting booklet and schedule, when they have been published. */
  fastingDownloads?: FastingDocument[];
};

/**
 * The switch between the two. Rendered once over the gallery and once at the
 * head of the list, rather than moved between them, because a control that
 * jumps when you use it is a control you have to find again.
 */
function ViewSwitch({
  view,
  onGallery,
  onList,
  className,
}: {
  view: "gallery" | "list";
  onGallery: () => void;
  onList: () => void;
  className: string;
}) {
  return (
    <div className={className} role="group" aria-label="How to browse">
      <button
        type="button"
        className="life-gallery__tab"
        aria-pressed={view === "gallery"}
        onClick={onGallery}
      >
        Gallery
      </button>
      <button
        type="button"
        className="life-gallery__tab"
        aria-pressed={view === "list"}
        onClick={onList}
      >
        List
      </button>
    </div>
  );
}

export function LifeGallery({ activities, fastingDownloads }: LifeGalleryProps) {
  const featured = galleryWorks(activities);
  const everything = allWorks(activities);
  const reduced = usePrefersReducedMotion();
  const wideGallery = useMediaQuery(LIFE_GALLERY_WIDE_QUERY);

  const [view, setView] = useState<"gallery" | "list">("gallery");
  /* Once somebody has pressed GALLERY themselves, a motion preference stops
     overriding them: they asked for the rail, so they get it. */
  const [chosen, setChosen] = useState(false);
  /* Whether the visitor has stepped inside. Until they have, the rail sits
     behind the invitation and takes no input at all. It survives a trip to
     the list and back; nobody wants to be shown the front door twice. */
  const [entered, setEntered] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const listTitle = useRef<HTMLHeadingElement>(null);
  const compactTitle = useRef<HTMLHeadingElement>(null);

  /* A rail that moves on its own and cannot be stopped or walked is the
     wrong thing to open with under a motion preference, so the list is what
     that asks for - until the visitor says otherwise. */
  const showGalleryView = view === "gallery" && (!wideGallery || !reduced || chosen);
  const showWalkthrough = showGalleryView && wideGallery;

  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("moment");
    if (slug && activities.some((activity) => activity.slug === slug)) setOpen(slug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* The address bar follows whatever is open, with `replaceState` so the
     back button still leaves the page rather than walking back through every
     activity somebody glanced at. */
  useEffect(() => {
    const url = new URL(window.location.href);
    if (open) url.searchParams.set("moment", open);
    else url.searchParams.delete("moment");
    if (url.href !== window.location.href) window.history.replaceState(null, "", url);
  }, [open]);

  const showList = useCallback(() => {
    setChosen(true);
    setView("list");
    /* Changing the view is no use to a keyboard or a screen reader unless
       focus goes with it. */
    requestAnimationFrame(() => listTitle.current?.focus({ preventScroll: true }));
  }, []);

  const showGallery = useCallback(() => {
    setChosen(true);
    setView("gallery");
    /* The gallery is one viewport pinned to the top of the page. Arriving at
       it from halfway down the list would show its lower half and nothing
       else. */
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => compactTitle.current?.focus({ preventScroll: true }));
  }, []);

  const activitiesBySlug = new Map(activities.map((activity) => [activity.slug, activity]));
  const ungroupedSlugs = activities
    .filter((activity) => !programmeSlugs.has(activity.slug))
    .map((activity) => activity.slug);

  const openWork = everything.find((work) => work.activity.slug === open) ?? null;

  /* Whichever of the two is on screen carries the page heading, and they are
     never both on screen - so there is never more than one h1 in the
     accessibility tree. In the gallery it is the invitation. */
  const ListHeading = showGalleryView ? "h2" : "h1";
  /* And the collections sit one level under whichever that was. */
  const CollectionHeading = showGalleryView ? "h3" : "h2";

  return (
    <>
      <section
        className="life-gallery"
        data-view={showGalleryView ? "gallery" : "list"}
        data-entered={entered ? "true" : "false"}
        aria-labelledby={showGalleryView ? "life-gallery-title" : "life-gallery-list-title"}
      >
        {showWalkthrough ? (
          <div className="life-gallery__shell">
            <PerspectiveStage
              works={featured}
              active={entered}
              onOpen={setOpen}
              /* Stop moving while a sheet is over the top. */
              paused={open !== null}
              reducedMotion={reduced}
            />

            {/* The invitation, dead centre, over the rail. It steps aside
                the moment you are in, so the photographs have the screen -
                which is the whole point of it being here rather than
                above. */}
            <div className="life-gallery__masthead" inert={entered ? true : undefined}>
              <h1 id="life-gallery-title" className="life-gallery__title">
                Step into <span>life at Kharis</span>
              </h1>
              <p className="life-gallery__lede">The Kharis we see day to day.</p>
              <button
                type="button"
                className="life-gallery__start"
                onClick={() => setEntered(true)}
              >
                Step inside
              </button>
            </div>

            <ViewSwitch
              view="gallery"
              onGallery={showGallery}
              onList={showList}
              className="life-gallery__switch life-gallery__switch--stage"
            />
          </div>
        ) : null}

        {showGalleryView && !wideGallery ? (
          <div className="life-gallery__compact">
            <div className="life-gallery__list-head">
              <div>
                <h1
                  id="life-gallery-title"
                  className="life-gallery__list-title"
                  ref={compactTitle}
                  tabIndex={-1}
                >
                  Life at Kharis
                </h1>
                <p className="life-gallery__list-lede">The Kharis we see day to day.</p>
              </div>
              <ViewSwitch
                view="gallery"
                onGallery={showGallery}
                onList={showList}
                className="life-gallery__switch life-gallery__switch--list"
              />
            </div>

            <p className="life-gallery__compact-hint">
              Swipe to browse. Tap a photo to learn more.
            </p>
            <ul className="life-gallery__compact-track" aria-label="Featured activities">
              {featured.map(({ activity }, index) => (
                <li key={activity.slug}>
                  <button
                    className="life-gallery__compact-card"
                    type="button"
                    aria-haspopup="dialog"
                    onClick={(event) => {
                      event.currentTarget.focus({ preventScroll: true });
                      setOpen(activity.slug);
                    }}
                  >
                    {/* The title below the photograph names the activity. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cdnImage(activity.image, { width: 640 })}
                      alt=""
                      width={640}
                      height={480}
                      loading={index < 3 ? "eager" : "lazy"}
                      decoding="async"
                    />
                    <span>{activity.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {/* Always in the markup, whichever view is showing: this is the page
            a crawler reads, and the page anyone who cannot use a moving rail
            is given instead. */}
        <div className="life-gallery__list" id="life-everything" hidden={showWalkthrough}>
          {/* The name and its line are one block, with the way back beside
              them. They were two, with the switch between: on a phone the
              title and the switch do not fit on one line, so the switch
              wrapped and landed in the middle of the sentence. */}
          <div className="life-gallery__list-head">
            <div>
              <ListHeading
                ref={listTitle}
                tabIndex={-1}
                className="life-gallery__list-title"
                id="life-gallery-list-title"
              >
                {showGalleryView ? "Explore by collection" : "Life at Kharis"}
              </ListHeading>
              {showGalleryView ? null : (
                <p className="life-gallery__list-lede">The Kharis we see day to day.</p>
              )}
            </div>
            {showGalleryView ? null : (
              <ViewSwitch
                view="list"
                onGallery={showGallery}
                onList={showList}
                className="life-gallery__switch life-gallery__switch--list"
              />
            )}
          </div>

          {/* The same four collections the rail is drawn from, as panes of
              the photographs themselves. All of them open at once and read
              top to bottom: a collection you have to click to see the
              contents of is a collection you cannot see is a collection. */}
          <div className="life-gallery__collections">
            {programme.map(({ title, preview, activities: slugs }, index) => (
              <section key={title} className="life-gallery__collection">
                {/* "The Christ Centered Collection", not a COLLECTION
                    eyebrow over a value. The eyebrow was a label telling you
                    what kind of thing you were looking at; this is what the
                    thing is called. "The" and "Collection" are set quieter
                    than the name so the value still carries the line. */}
                <CollectionHeading className="life-gallery__collection-title">
                  <span className="life-gallery__collection-quiet">The</span> {title}{" "}
                  <span className="life-gallery__collection-quiet">Album</span>
                </CollectionHeading>
                <p className="life-gallery__collection-lede">{preview}</p>

                <ul className="life-gallery__panes">
                  {(index === programme.length - 1 ? [...slugs, ...ungroupedSlugs] : slugs).map(
                    (slug) => {
                      const activity = activitiesBySlug.get(slug);
                      if (!activity) return null;
                      return (
                        <li key={slug}>
                          <button
                            type="button"
                            className="life-gallery__pane"
                            aria-haspopup="dialog"
                            onClick={() => setOpen(activity.slug)}
                          >
                            {/* The mount holds the picture; the pane
                                around it is the frame. */}
                            <span className="life-gallery__pane-art">
                              {/* No alt text: the name is printed across the
                                  foot of the picture in real text, so
                                  describing the photograph here would have a
                                  screen reader announce the same button
                                  twice. */}
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                className="life-gallery__pane-shot"
                                src={cdnImage(activity.image, {
                                  width: 480,
                                  height: 480,
                                  fit: "cover",
                                })}
                                srcSet={paneSrcSet(activity.image)}
                                sizes="(max-width: 560px) 38vw, (max-width: 1100px) 27vw, 14rem"
                                width={480}
                                height={480}
                                alt=""
                                loading="lazy"
                                decoding="async"
                              />
                              <span className="life-gallery__pane-name">{activity.title}</span>
                            </span>
                          </button>
                        </li>
                      );
                    },
                  )}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </section>

      {openWork ? (
        <ActivityDetail
          work={openWork}
          works={everything}
          onClose={() => setOpen(null)}
          onSelect={setOpen}
          downloads={openWork.activity.slug === "fasting" ? fastingDownloads : undefined}
        />
      ) : null}
    </>
  );
}
