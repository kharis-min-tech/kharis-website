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
 * GALLERY and LIST are the same activities, and that is meant exactly: the
 * same set, never a subset. The rail carries them past you in the order they
 * are hung, the list groups every one of them under the value it belongs to.
 * Neither is a fallback for the other and neither is a different page - they
 * are one component with a switch, and the switch is in the same place in
 * both. Anything true of one is true of the other, so a visitor can move
 * between them without wondering what they just stopped being shown.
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
import { ArrowDown, ArrowUp } from "lucide-react";
import { allWorks } from "@/lib/life-gallery";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import { ActivityDetail, type FastingDocument } from "./life-gallery/ActivityDetail";
import "./life-gallery.css";

/**
 * Client-only: it measures the word against the viewport, listens for
 * gestures and turns on a requestAnimationFrame loop, so there is nothing
 * useful to server-render. The list is server-rendered and is what a
 * crawler sees.
 *
 * The third thing to stand here. `PerspectiveStage` was a rail of
 * photographs flying past towards a vanishing point; `DomeStage` put you
 * inside a sphere of them. The dome read as a viewer rather than as the
 * church, so the photographs now spell the church's own name and you walk
 * along them. See WordWall.tsx.
 */
const WordWall = dynamic(
  () => import("./life-gallery/WordWall").then((module) => module.WordWall),
  { ssr: false, loading: () => <div className="life-gallery__loading" aria-hidden /> },
);

/**
 * The collections: the four church values, the lines under them, and what
 * hangs in each.
 *
 * This is the page's own running order, and it is not the gallery's: the
 * rail hangs every activity in a walking order that alternates the quiet and
 * the loud, and this groups the same ones by what they are for. Two orders,
 * one set.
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
 * The way from one to the other: one button, naming where it goes. It used
 * to be a two-part Gallery/List switch in both places, and half of each was
 * the place you were already standing in.
 */
function GoTo({
  label,
  onClick,
  direction,
  className,
}: {
  label: string;
  onClick: () => void;
  /** Which way the page moves, when the list is under the wall. */
  direction?: "down" | "up";
  className: string;
}) {
  const Arrow = direction === "down" ? ArrowDown : direction === "up" ? ArrowUp : null;
  return (
    <div className={className}>
      <button type="button" className="life-gallery__tab life-gallery__go" onClick={onClick}>
        {label}
        {Arrow ? <Arrow aria-hidden className="life-gallery__go-arrow" /> : null}
      </button>
    </div>
  );
}

/* A slower, eased glide than the browser's own smooth scroll, which on a
   phone is quick and stops dead. The page asks for `scroll-behavior: smooth`
   on html, so each step is written as "instant" or the browser would ease
   every frame again. A touch, wheel or key from the visitor lets go of it. */
function glideTo(top: number): () => void {
  const from = window.scrollY;
  const distance = top - from;
  if (Math.abs(distance) < 2) return () => {};
  const duration = Math.min(1200, Math.max(800, Math.abs(distance) * 0.9));
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let frame = 0;
  let start = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("touchstart", stop);
    window.removeEventListener("wheel", stop);
    window.removeEventListener("keydown", stop);
  };
  const step = (now: number) => {
    if (!start) start = now;
    const t = Math.min(1, (now - start) / duration);
    window.scrollTo({ top: from + distance * ease(t), behavior: "instant" });
    if (t < 1) frame = requestAnimationFrame(step);
    else stop();
  };
  window.addEventListener("touchstart", stop, { passive: true });
  window.addEventListener("wheel", stop, { passive: true });
  window.addEventListener("keydown", stop);
  frame = requestAnimationFrame(step);
  return stop;
}

export function LifeGallery({ activities, fastingDownloads }: LifeGalleryProps) {
  const everything = allWorks(activities);
  const reduced = usePrefersReducedMotion();

  const [view, setView] = useState<"gallery" | "list">("gallery");
  /* Once somebody has pressed GALLERY themselves, a motion preference stops
     overriding them: they asked for the rail, so they get it. */
  const [chosen, setChosen] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const listTitle = useRef<HTMLHeadingElement>(null);
  /* Lets go of a glide still running when another starts or the page goes. */
  const glide = useRef<(() => void) | null>(null);
  useEffect(() => () => glide.current?.(), []);

  /* A rail that moves on its own and cannot be stopped or walked is the
     wrong thing to open with under a motion preference, so the list is what
     that asks for - until the visitor says otherwise. */
  const showGalleryView = view === "gallery" && (!reduced || chosen);
  /* The list hangs under the wall on every screen, and the buttons between
     them glide the page rather than swapping one for the other. */
  const listBelow = showGalleryView;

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

  /* Prints still below the screen wait, and come up once as they are
     reached. The mark goes on here rather than in the markup, so the list a
     crawler reads, or a browser without this script, is never hidden. */
  const collections = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = collections.current;
    if (!root || reduced) return;
    const waiting = [...root.querySelectorAll<HTMLElement>(".life-gallery__panes > li")].filter(
      (print) => print.getBoundingClientRect().top > window.innerHeight,
    );
    const seen = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          (entry.target as HTMLElement).dataset.print = "up";
          seen.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -6% 0px" },
    );
    waiting.forEach((print) => {
      print.dataset.print = "waiting";
      seen.observe(print);
    });
    return () => {
      seen.disconnect();
      waiting.forEach((print) => delete print.dataset.print);
    };
  }, [reduced]);

  const showList = useCallback(() => {
    setChosen(true);
    if (listBelow) {
      const list = document.getElementById("life-everything");
      if (list) {
        const margin = parseFloat(getComputedStyle(list).scrollMarginTop) || 0;
        const top = list.getBoundingClientRect().top + window.scrollY - margin;
        glide.current?.();
        if (reduced) window.scrollTo({ top, behavior: "instant" });
        else glide.current = glideTo(top);
      }
      listTitle.current?.focus({ preventScroll: true });
      return;
    }
    setView("list");
    /* Changing the view is no use to a keyboard or a screen reader unless
       focus goes with it. */
    requestAnimationFrame(() => listTitle.current?.focus({ preventScroll: true }));
  }, [listBelow, reduced]);

  const showGallery = useCallback(() => {
    setChosen(true);
    setView("gallery");
    /* The gallery is one viewport pinned to the top of the page. Arriving at
       it from halfway down the list would show its lower half and nothing
       else. */
    glide.current?.();
    if (listBelow && !reduced) glide.current = glideTo(0);
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [listBelow, reduced]);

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
        aria-labelledby={showGalleryView ? "life-gallery-title" : "life-gallery-list-title"}
      >
        {showGalleryView ? (
          <div className="life-gallery__shell">
            {/* The wall hangs everything, not a featured subset: the
                page's own rule is that it does not sort, and a wall that
                runs on for ever has room for all of it. The rail took
                `featured` because a line has two ends and a wall does
                not. */}
            <WordWall
              works={everything}
              onOpen={setOpen}
              /* Stops taking input while a sheet is over the top. */
              paused={open !== null}
              reducedMotion={reduced}
            />

            <GoTo
              label="See the list"
              onClick={showList}
              direction={listBelow ? "down" : undefined}
              className="life-gallery__switch life-gallery__switch--stage"
            />
          </div>
        ) : null}

        {/* Always in the markup, whichever view is showing: this is the page
            a crawler reads, and the page anyone who cannot use a moving rail
            is given instead. */}
        <div
          className="life-gallery__list"
          id="life-everything"
          hidden={showGalleryView && !listBelow}
        >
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
                Life at Kharis
              </ListHeading>
              {/* Not the same line as the wall's above it. Both are in the
                  markup at once, so one sentence written twice is a
                  sentence a crawler reads twice. */}
              <p className="life-gallery__list-lede">Everything, in the order it happens.</p>
            </div>
            <GoTo
              label="Back to the gallery"
              onClick={showGallery}
              direction={listBelow ? "up" : undefined}
              className="life-gallery__switch life-gallery__switch--list"
            />
          </div>

          {/* The same four collections the rail is drawn from, as panes of
              the photographs themselves. All of them open at once and read
              top to bottom: a collection you have to click to see the
              contents of is a collection you cannot see is a collection. */}
          <div className="life-gallery__collections" ref={collections}>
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
