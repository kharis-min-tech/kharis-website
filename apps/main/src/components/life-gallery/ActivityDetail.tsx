/**
 * What opens when you choose a picture off the rail: that thing, written out
 * in full, without leaving the gallery.
 *
 * Laid out like a page in an exhibition catalogue - the work large on one
 * side, the writing on the other, stacking to one column when there is not
 * the width for two. Everything in it comes from the activity's own entry in
 * `life-activities.ts`: its blurb, its body, how often it happens and who it
 * is for. There is nothing to buy, nothing to configure and nothing to put
 * in a basket; the one thing it asks you to do is talk to somebody.
 *
 * ONE RAIL, NOT A POSTER AND A GRID
 * ---------------------------------
 * The picture you chose is slide zero of the activity's own set, not a
 * different kind of thing with a row of extras below it. Choosing any
 * thumbnail brings it up large; the large one follows a swipe, or steps with
 * the arrows or the arrow keys. That is what "look into the
 * other pictures" means here, and it is why nobody has to go to another page
 * to do it.
 */
"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { cdnImage, cdnSrcSet } from "@/lib/image-cdn";
import type { LifeActivity } from "@/lib/life-activities";
import { LIFE_CATEGORIES } from "@/lib/life-content";
import { nearbyWorks, type GalleryAction, type GalleryWork } from "@/lib/life-gallery";
import { useDialog } from "@/lib/use-dialog";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";

/** The lead picture is about half the sheet on a desktop and all of it on a phone. */
const LEAD_WIDTHS = [640, 960, 1400, 1920] as const;
/** Past this much horizontal travel a drag on the picture was a swipe. */
const SWIPE = 40;

export type FastingDocument = { title: string; url: string };

export type ActivityDetailProps = {
  work: GalleryWork;
  /** Every active activity, for "Keep exploring". */
  works: GalleryWork[];
  onClose: () => void;
  onSelect: (slug: string) => void;
  downloads?: FastingDocument[];
};

/**
 * The longer write-up some activities already have elsewhere on the site.
 * Fasting and Departments each have a full page of their own; where
 * one exists, its own call to action is offered as a second, quieter step so
 * this sheet does not become a dead end for the three best-documented things
 * the church does.
 */
function deeperRoute(activity: LifeActivity) {
  const category = LIFE_CATEGORIES.find((entry) => entry.slug === activity.slug);
  if (!category) return null;
  return { label: category.cta.label, href: category.cta.href, quote: category.quote };
}

/** Every picture this activity has, the one on the rail first. */
function Pictures({ activity }: { activity: LifeActivity }) {
  const slides = [{ src: activity.image, alt: activity.alt }, ...(activity.gallery ?? [])];
  const [index, setIndex] = useState(0);
  const dragStart = useRef<number | null>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  /* Where it has been sent, which is ahead of `index` while it slides. */
  const target = useRef(0);
  const rest = useRef(0);
  useEffect(() => () => window.clearTimeout(rest.current), []);
  const reduced = usePrefersReducedMotion();

  /* The pictures sit side by side in a strip the browser scrolls and snaps,
     so on a phone the picture is under the finger the whole way. It used to
     be one image whose address was swapped: the blurred ground behind it
     changed at once, the photograph only when it had downloaded, and in
     between the old one hung over the new one's colours.

     One step slides. A jump further along cuts, rather than running every
     picture in between past you, and so does a key press. */
  const show = useCallback(
    (to: number, slide: boolean) => {
      const track = trackRef.current;
      if (!track) return;
      const near = Math.abs(to - target.current) === 1;
      target.current = to;
      track.scrollTo({
        left: to * track.clientWidth,
        behavior: slide && near && !reduced ? "smooth" : "instant",
      });
    },
    [reduced],
  );

  const go = useCallback(
    (delta: number, slide = true) =>
      show((target.current + delta + slides.length) % slides.length, slide),
    [show, slides.length],
  );

  useEffect(() => {
    if (slides.length < 2) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      go(event.key === "ArrowRight" ? 1 : -1, false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, slides.length]);

  /* Whichever thumbnail is now current has to bring itself into view: on a
     long set it will usually be off the side of the rail, not visible. The
     rail is scrolled by itself, because scrollIntoView moved the whole sheet
     when the rail was below the fold. */
  useEffect(() => {
    const rail = railRef.current;
    const thumb = rail?.children[index] as HTMLElement | undefined;
    if (!rail || !thumb) return;
    const by =
      thumb.getBoundingClientRect().left +
      thumb.offsetWidth / 2 -
      (rail.getBoundingClientRect().left + rail.clientWidth / 2);
    rail.scrollTo({ left: rail.scrollLeft + by, behavior: reduced ? "instant" : "smooth" });
  }, [index, reduced]);

  return (
    <div className="life-detail__visual">
      <figure
        className="life-detail__lead"
        /* A finger scrolls the strip itself; this is a mouse doing the same. */
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse") return;
          dragStart.current = event.clientX;
        }}
        onPointerUp={(event) => {
          if (dragStart.current === null) return;
          const dx = event.clientX - dragStart.current;
          dragStart.current = null;
          if (Math.abs(dx) > SWIPE) go(dx < 0 ? 1 : -1);
        }}
      >
        {/* These sets mix portrait and landscape in one rail, so filling a
            fixed frame means cropping - and on a portrait shot what a centred
            crop takes is the heads. The picture is shown whole instead, over
            a blurred copy of itself that fills whatever it leaves, so the
            frame is the same size either way.

            The wash is blurred past recognition and scaled up, so it has no
            use for detail: 48px of picture is indistinguishable from 2000px
            once `filter: blur()` has had it, and costs about 1KB. */}
        <div
          className="life-detail__track"
          ref={trackRef}
          tabIndex={-1}
          onScroll={(event) => {
            const track = event.currentTarget;
            const at = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
            if (at !== index && slides[at]) setIndex(at);
            /* Once it has come to rest, however it got there, the next step
               is counted from here. A timer, as Safari only lately learned
               to say when a scroll has ended. */
            window.clearTimeout(rest.current);
            rest.current = window.setTimeout(() => {
              target.current = at;
            }, 140);
          }}
        >
          {slides.map((slide, i) => (
            <div key={slide.src} className="life-detail__slide" aria-hidden={i !== index}>
              {/* Only the picture showing and the ones either side, so the
                  next is already here when it is asked for and a set of
                  twenty is not twenty downloads. */}
              {Math.abs(i - index) <= 1 ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    className="life-detail__wash"
                    src={cdnImage(slide.src, { width: 48, quality: 60 })}
                    alt=""
                    aria-hidden
                    draggable={false}
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    className="life-detail__shot"
                    src={cdnImage(slide.src, { width: 1400 })}
                    srcSet={cdnSrcSet(slide.src, LEAD_WIDTHS)}
                    sizes="(max-width: 900px) 100vw, 46vw"
                    alt={slide.alt}
                    draggable={false}
                    onLoad={(event) => {
                      event.currentTarget.dataset.ready = "true";
                    }}
                  />
                </>
              ) : null}
            </div>
          ))}
        </div>

        {slides.length > 1 ? (
          <>
            <button
              type="button"
              className="life-detail__nav life-detail__nav--prev"
              aria-label="Previous picture"
              onClick={() => go(-1)}
            >
              <span aria-hidden>‹</span>
            </button>
            <button
              type="button"
              className="life-detail__nav life-detail__nav--next"
              aria-label="Next picture"
              onClick={() => go(1)}
            >
              <span aria-hidden>›</span>
            </button>
            <span className="life-detail__count" aria-hidden>
              {index + 1} / {slides.length}
            </span>
          </>
        ) : null}
      </figure>

      {slides.length > 1 ? (
        <div className="life-detail__rail" role="list" ref={railRef}>
          {slides.map((shot, i) => (
            <button
              key={shot.src}
              type="button"
              role="listitem"
              className={`life-detail__thumb${i === index ? " is-current" : ""}`}
              aria-current={i === index}
              aria-label={`Show picture ${i + 1} of ${slides.length}: ${shot.alt}`}
              onClick={() => show(i, true)}
            >
              {/* A 76px square, so 160 covers a 2x screen. A browser decodes
                  to uncompressed RGBA whatever size it draws at, so a full
                  upload behind a thumbnail is 10MB of bitmap for nothing. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cdnImage(shot.src, { width: 160, height: 160, fit: "cover" })}
                alt=""
                width={76}
                height={76}
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function ActivityDetail({ work, works, onClose, onSelect, downloads }: ActivityDetailProps) {
  const sheetRef = useDialog(true, onClose);
  const { activity, action } = work;
  const deeper = deeperRoute(activity);
  const quotes = [activity.quote, deeper?.quote].filter((quote) => quote !== undefined);
  const exploring = nearbyWorks(activity.slug, works);

  /* At most one onward link, and only where there is a real page at the end
     of it. `action` wins when it exists, because `deeper` is the older
     per-category call to action and two of the three it offers are the
     contact page under another name - which is the thing being taken out.
     Where there is no action, `deeper` is worth having on its own: it is
     what puts "Join us in prayer" under Fasting. */
  const link: GalleryAction | null =
    action ?? (deeper ? { label: deeper.label, href: deeper.href, external: false } : null);

  return (
    <div
      className="life-detail"
      role="dialog"
      aria-modal="true"
      aria-labelledby="life-detail-title"
    >
      <button
        type="button"
        className="life-detail__scrim"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
      />

      <div ref={sheetRef} className="life-detail__sheet" tabIndex={-1}>
        <button type="button" className="life-detail__close" onClick={onClose}>
          <span aria-hidden>←</span> Back to the gallery
        </button>

        <div className="life-detail__body">
          {/* Keyed, so another activity opens on its own first picture. */}
          <Pictures key={activity.slug} activity={activity} />

          <div className="life-detail__text">
            <p className="life-detail__kicker">Life at Kharis</p>
            <h2 id="life-detail-title" className="life-detail__title">
              {activity.title}
            </h2>
            <p className="life-detail__blurb">{activity.blurb}</p>
            <p className="life-detail__copy">{activity.body}</p>

            {quotes.map((quote) => (
              <blockquote key={quote.source} className="life-detail__quote">
                <p>{quote.text}</p>
                <cite>{quote.source}</cite>
              </blockquote>
            ))}

            {/* There was a How often / Who it is for table here. Both are
                already in the writing above it, and a specification panel
                under a photograph of a church weekend reads like a product
                listing for something that is not for sale. */}

            {link ? (
              <div className="life-detail__actions">
                <Link
                  className="life-detail__link"
                  href={link.href}
                  {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : null)}
                >
                  {link.label}
                </Link>
              </div>
            ) : null}

            {downloads?.length ? (
              <ul className="life-detail__downloads">
                {downloads.map((document) => (
                  <li key={document.url}>
                    <a href={document.url} target="_blank" rel="noopener noreferrer">
                      {document.title}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>

        {exploring.length ? (
          <section className="life-detail__more" aria-label="Keep exploring">
            <h3>Keep exploring</h3>
            <ul>
              {exploring.map((next) => (
                <li key={next.activity.slug}>
                  <button type="button" onClick={() => onSelect(next.activity.slug)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cdnImage(next.activity.image, { width: 240, height: 240, fit: "cover" })}
                      alt=""
                      width={60}
                      height={60}
                      loading="lazy"
                      decoding="async"
                    />
                    <span>
                      <strong>{next.activity.title}</strong>
                      <span>{next.caption}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
