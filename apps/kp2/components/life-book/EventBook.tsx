"use client";

import {
  animate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import {
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ComicGallery } from "@/components/ComicGallery";
import type { EventChapter } from "./data";
import { RetroDither, hex, sameOrigin } from "./RetroDither";
import {
  SCRUB_SPRING,
  announceEventPage,
  cdn,
  cdnSet,
  glidePageTo,
  pinScrollY,
  stopGlide,
  useCompact,
  useSectionSnap,
  type JourneyGoto,
} from "./motion";

/* ------------------------------------------------------------------------------------------ */
/* Pages                                                                                       */
/* ------------------------------------------------------------------------------------------ */

type PageCtx = {
  live: boolean;
  near: boolean;
  openGallery: (id: string) => void;
  goToEvent: (i: number) => void;
};
type PageDef = { key: string; label: string | null; render: (ctx: PageCtx) => ReactNode };

function Picture({
  photo,
  width,
  near,
  className,
}: {
  photo: EventChapter["splash"];
  width: number;
  near: boolean;
  className?: string;
}) {
  if (!near) return <span className={`lb-ph ${className ?? ""}`} aria-hidden="true" />;
  return (
    <img
      className={className}
      draggable={false}
      src={cdn(photo.src, width)}
      srcSet={cdnSet(photo.src, [Math.round(width / 2), width, Math.round(width * 1.6)])}
      sizes={`${Math.round(width / 2)}px`}
      alt={photo.alt}
      decoding="async"
      style={photo.position ? { objectPosition: photo.position } : undefined}
    />
  );
}

/** Plays its clip only while its spread is open. */
function PageVideo({ event, live }: { event: EventChapter; live: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (live) video.play().catch(() => {});
    else video.pause();
  }, [live]);
  if (!event.video) return null;
  return (
    <video
      ref={ref}
      className="lb-splash__video"
      src={live ? event.video.src : undefined}
      poster={cdn(event.video.poster, 900)}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
    />
  );
}

function TitlePage({ goToEvent, chapters }: PageCtx & { chapters: EventChapter[] }) {
  return (
    <div className="lb-titlepage">
      <p className="lb-kicker">Chapter 2</p>
      <h2 className="lb-titlepage__title">
        Our <span>Moments</span>
      </h2>
      <p className="lb-titlepage__lede">
        The everyday moments that bring our church family together
      </p>
      <ol className="lb-titlepage__list">
        {chapters.map((event, i) => (
          <li key={event.id}>
            <button type="button" onClick={() => goToEvent(i)} data-accent={event.accent}>
              <span className="lb-titlepage__num">{String(i + 1).padStart(2, "0")}</span>
              <span>{event.title}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="lb-titlepage__hint">
        <span className="material-symbols-outlined" aria-hidden="true">
          swipe_left
        </span>
        <span className="lb-only-compact">Swipe to turn the page</span>
        <span className="lb-only-wide">Drag a page, scroll or use ← → to turn</span>
      </p>
    </div>
  );
}

function SplashPage({
  event,
  index,
  live,
  near,
}: { event: EventChapter; index: number } & PageCtx) {
  return (
    <div className="lb-splash" data-accent={event.accent} data-event={event.id}>
      <div className="lb-splash__media">
        <Picture photo={event.splash} width={900} near={near} className="lb-splash__img" />
        {near ? <PageVideo event={event} live={live} /> : null}
        <span className="lb-splash__dots" aria-hidden="true" />
      </div>
      <p className="lb-caption lb-splash__chapter">Chapter {index + 1}</p>
      <span className="lb-sfx lb-splash__sfx" aria-hidden="true">
        {event.sfx}
      </span>
      <h3 className="lb-splash__title">{event.title}</h3>
      {event.placeholder ? (
        <span className="lb-splash__placeholder">Photos coming soon</span>
      ) : null}
    </div>
  );
}

function StoryPage({ event, near, openGallery }: { event: EventChapter } & PageCtx) {
  return (
    <div className="lb-story" data-accent={event.accent} data-event={event.id}>
      <p className="lb-story__tagline">{event.tagline}</p>
      <p className="lb-story__copy">{event.story}</p>
      <div
        className="lb-story__panels"
        data-panel-bubbles={event.panelBubbles ? "true" : undefined}
      >
        {event.panels.map((photo, i) => (
          <div key={photo.src} className="lb-story__panel-group">
            {event.panelBubbles?.[i] ? (
              <p className={`lb-bubble lb-story__panel-bubble lb-story__panel-bubble--${i}`}>
                “{event.panelBubbles[i].quote}”<span>{event.panelBubbles[i].reference}</span>
              </p>
            ) : null}
            <div className={`lb-story__panel lb-story__panel--${i}`}>
              <Picture photo={photo} width={520} near={near} />
            </div>
          </div>
        ))}
        {!event.panelBubbles ? <p className="lb-bubble lb-story__bubble">{event.bubble}</p> : null}
      </div>
      <dl className="lb-story__facts">
        {event.facts.map((fact) => (
          <div key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>
      {event.gallery.length > 0 ? (
        <button
          type="button"
          className="lb-button lb-story__gallery"
          onClick={() => openGallery(event.id)}
        >
          See the photos
          <span className="sr-only"> from {event.title}</span>
          <span className="material-symbols-outlined" aria-hidden="true">
            photo_library
          </span>
        </button>
      ) : null}
    </div>
  );
}

function EndPage() {
  return (
    <div className="lb-endpage">
      <span className="lb-sfx lb-endpage__sfx" aria-hidden="true">
        To be continued…
      </span>
      <p className="lb-endpage__copy">
        There’s more where that came from. Keep scrolling for more adventures.
      </p>
      <span className="material-symbols-outlined lb-endpage__arrow" aria-hidden="true">
        south
      </span>
    </div>
  );
}

function buildPages(chapters: EventChapter[]): PageDef[] {
  const pages: PageDef[] = [
    {
      key: "title",
      label: "Our Moments",
      render: (ctx) => <TitlePage {...ctx} chapters={chapters} />,
    },
  ];
  chapters.forEach((event, index) => {
    pages.push({
      key: `${event.id}-splash`,
      label: event.short,
      render: (ctx) => <SplashPage event={event} index={index} {...ctx} />,
    });
    pages.push({
      key: `${event.id}-story`,
      label: event.short,
      render: (ctx) => <StoryPage event={event} {...ctx} />,
    });
  });
  pages.push({ key: "end", label: "To be continued", render: () => <EndPage /> });
  return pages;
}

/* ------------------------------------------------------------------------------------------ */
/* Leaves                                                                                      */
/* ------------------------------------------------------------------------------------------ */

/* Paper bend ----------------------------------------------------------------------------- */

/** How far (as a fraction of a turn) the outer edge runs ahead of the spine mid-turn. */
const BEND_LEAD = 0.18;
/** The bent page is drawn as this many hinged strips. More is smoother and costs more DOM. */
const STRIPS_WIDE = 12;
/** Phones: the bend is subtler on a narrow page, so fewer strips read the same and cost less. */
const STRIPS_COMPACT = 6;
/** Leaves this close to the reader keep their strips mounted, ready to turn. */
const ARM_RANGE = 0.9;
/** A turn this close to 0 or 1 is treated as landed. */
const LANDED = 0.01;
const PERSPECTIVE = "perspective(2400px)";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const rad = (deg: number) => (deg * Math.PI) / 180;

/**
 * The angle (deg, 0 flat on the right, -180 flat on the left) of the paper at distance `s` from
 * the spine (0) to the outer edge (1), at turn progress `t`.
 *
 * The outer edge leads and the spine trails by up to BEND_LEAD of a turn, most at mid-turn and
 * none at either end, so the page lies flat when it lands. The difference is spread along the
 * page by s², so the inner margin stays anchored to the gutter and the bow gathers towards the
 * outer edge, which rises, passes vertical and shows the reverse while the spine side follows.
 */
function paperAngle(t: number, s: number) {
  const lead = BEND_LEAD * Math.sin(Math.PI * t);
  const spine = -180 * clamp01(t - lead);
  const edge = -180 * clamp01(t + lead);
  return spine + (edge - spine) * s * s;
}

/** Light falls off as a face turns away from the reader. */
const frontShade = (phi: number) => (1 - Math.cos(rad(phi))) * 0.42;
const backShade = (phi: number) => (1 + Math.cos(rad(phi))) * 0.42;
/** A narrow sheen where the curve catches the light: front faces at -35°, backs at -145°. */
const gloss = (phi: number, peak: number) => {
  const c = Math.cos(rad(phi - peak));
  return c > 0 ? Math.pow(c, 16) * 0.5 : 0;
};

/** Horizontal reach of the turning page's outer edge, in page widths (negative = over the left). */
function edgeReach(t: number, strips: number) {
  let x = 0;
  for (let i = 0; i < strips; i++) x += Math.cos(rad(paperAngle(t, (i + 0.5) / strips)));
  return x / strips;
}

/** Horizontal position of the point `grip` (0 spine, 1 edge) along the turning page, in page widths. */
function pointReach(t: number, grip: number, strips: number) {
  let x = 0;
  for (let i = 0; i < strips; i++) {
    const share = Math.min(1, Math.max(0, grip * strips - i));
    if (share <= 0) break;
    x += Math.cos(rad(paperAngle(t, (i + 0.5) / strips))) * share;
  }
  return x / strips;
}

/** The turn progress that puts the point `grip` at `reach`: what a drag holding it there means. */
function tForPoint(reach: number, grip: number, strips: number) {
  if (reach >= pointReach(0, grip, strips)) return 0;
  if (reach <= pointReach(1, grip, strips)) return 1;
  let lo = 0;
  let hi = 1;
  for (let k = 0; k < 20; k++) {
    const mid = (lo + hi) / 2;
    if (pointReach(mid, grip, strips) > reach) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** On phones, a swipe this share of the page width completes a turn. */
const SWIPE_SPAN = 0.85;

/**
 * Phones: turn progress for a horizontal finger movement `dx` (px). Both directions use the
 * same straight-line rule, so next and previous feel identical: the page turns in proportion
 * to how far the finger travels, with no lurch at the start, and a single swipe across most of
 * the page always finishes the turn under the finger. Moving back towards the start undoes it.
 */
function swipeProgress(dx: number, forward: boolean, pageWidth: number) {
  const travel = (forward ? -dx : dx) / (pageWidth * SWIPE_SPAN);
  const p = Math.min(1, Math.max(0, travel));
  return forward ? p : 1 - p;
}

type StripRefs = {
  strip: HTMLDivElement | null;
  front: HTMLDivElement | null;
  back: HTMLDivElement | null;
  frontShade: HTMLSpanElement | null;
  frontGloss: HTMLSpanElement | null;
  backShade: HTMLSpanElement | null;
  backGloss: HTMLSpanElement | null;
};

/**
 * One vertical slice of the bending page, hinged on its left edge to the slice before it. Each
 * slice shows its own part of the page on the front and the mirrored part of the reverse on the
 * back, and carries the next slice, so turning each one a little further bends the whole page.
 */
function Strip({
  i,
  n,
  front,
  back,
  refs,
}: {
  i: number;
  n: number;
  front: ReactNode;
  back: ReactNode;
  refs: StripRefs[];
}) {
  const slot = (refs[i] ??= {
    strip: null,
    front: null,
    back: null,
    frontShade: null,
    frontGloss: null,
    backShade: null,
    backGloss: null,
  });
  return (
    <div
      className="lb-strip"
      ref={(el) => {
        slot.strip = el;
      }}
      style={{ "--i": i, "--n": n } as React.CSSProperties}
    >
      <div className="lb-strip__face lb-strip__front" ref={(el) => void (slot.front = el)}>
        <div className="lb-strip__page lb-strip__page--front lb-paper">{front}</div>
        <span className="lb-strip__shade" ref={(el) => void (slot.frontShade = el)} />
        <span className="lb-strip__gloss" ref={(el) => void (slot.frontGloss = el)} />
      </div>
      <div className="lb-strip__face lb-strip__back" ref={(el) => void (slot.back = el)}>
        <div className="lb-strip__page lb-strip__page--back lb-paper">{back}</div>
        <span className="lb-strip__shade" ref={(el) => void (slot.backShade = el)} />
        <span className="lb-strip__gloss" ref={(el) => void (slot.backGloss = el)} />
      </div>
      {i + 1 < n ? <Strip i={i + 1} n={n} front={front} back={back} refs={refs} /> : null}
    </div>
  );
}

/**
 * One sheet of the book, hinged on its left edge at the spine.
 *
 * At rest it is a flat, two-sided card: the live page on the front, the next left-hand page on
 * the back (pre-rotated 180°, so it reads correctly once turned). While it turns it swaps to a
 * bendable copy made of hinged strips (see Strip and paperAngle), shaded per strip so light rolls
 * across the curve. Angles are written straight to the DOM each frame, without React renders.
 *
 * Flat leaves stack by z-index (the next unread leaf on top of the right pile, the last read on
 * top of the left pile) and the turning leaf rides above both. Each leaf carries its own
 * perspective, so there is no shared 3D context to depth-sort and nothing z-fights.
 */
function Leaf({
  index,
  turn,
  strips,
  front,
  back,
  frontStill,
  backStill,
}: {
  index: number;
  turn: MotionValue<number>;
  strips: number;
  front: ReactNode;
  back: ReactNode;
  /** Copies for the strips: no playing video, no focusable controls. */
  frontStill: ReactNode;
  backStill: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const refs = useRef<StripRefs[]>([]);
  const isArmed = (v: number) => v > index - ARM_RANGE && v < index + 1 + ARM_RANGE;
  const [armed, setArmed] = useState(() => isArmed(turn.get()));
  const armedRef = useRef(armed);
  armedRef.current = armed;

  const paint = useCallback(
    (v: number) => {
      const root = rootRef.current;
      if (!root) return;
      // Springs settle a hair short of a whole page; within 1% of flat counts as flat, so the
      // resting page is always the live one (its video plays and its buttons work).
      const raw = clamp01(v - index);
      const t = raw < LANDED ? 0 : raw > 1 - LANDED ? 1 : raw;
      const turning = t > 0 && t < 1;
      const bend = turning && armedRef.current && refs.current.length === strips;
      root.style.zIndex = String(turning ? 200 : t >= 1 ? 10 + index : 100 - index);
      root.dataset.side = t >= 0.5 ? "left" : "right";
      root.toggleAttribute("data-bend", bend);
      if (!bend) {
        // Flat card (or a turn that outran its strips): one rigid rotation.
        root.style.transform = `${PERSPECTIVE} rotateY(${-180 * t}deg)`;
        return;
      }
      root.style.transform = PERSPECTIVE;
      let previous = 0;
      for (let i = 0; i < strips; i++) {
        const r = refs.current[i]!;
        const phi = paperAngle(t, (i + 0.5) / strips);
        if (r.strip) r.strip.style.transform = `rotateY(${phi - previous}deg)`;
        previous = phi;
        // Explicitly hide the face pointing away; some browsers leak its mirrored content.
        if (r.front) r.front.style.visibility = phi > -90 ? "visible" : "hidden";
        if (r.back) r.back.style.visibility = phi <= -90 ? "visible" : "hidden";
        if (r.frontShade) r.frontShade.style.opacity = frontShade(phi).toFixed(3);
        if (r.backShade) r.backShade.style.opacity = backShade(phi).toFixed(3);
        if (r.frontGloss) r.frontGloss.style.opacity = gloss(phi, -35).toFixed(3);
        if (r.backGloss) r.backGloss.style.opacity = gloss(phi, -145).toFixed(3);
      }
    },
    [index, strips],
  );

  useMotionValueEvent(turn, "change", (v) => {
    const next = isArmed(v);
    // Building a sheet's strip copies is heavy; as an interruptible transition it yields to
    // animation frames instead of stalling the page as it lands.
    if (next !== armedRef.current) startTransition(() => setArmed(next));
    paint(v);
  });
  // Paint on mount, and again once the strips exist (or are gone).
  useLayoutEffect(() => {
    if (!armed) refs.current = [];
    paint(turn.get());
  }, [armed, paint, turn]);

  return (
    <div ref={rootRef} className="lb-leaf" data-leaf={index}>
      <div className="lb-leaf__face lb-leaf__front lb-paper">{front}</div>
      <div className="lb-leaf__face lb-leaf__back lb-paper">{back}</div>
      {armed ? (
        <div className="lb-bend" aria-hidden="true" inert>
          <Strip i={0} n={strips} front={frontStill} back={backStill} refs={refs.current} />
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* The book                                                                                    */
/* ------------------------------------------------------------------------------------------ */

/** A quiet dither: close tones, a faint photo, a soft gold lens. Raise these for more punch. */
const DITHER_LOOK = {
  darkColor: hex("#170932"),
  lightColor: hex("#3b1f78"),
  lensColor: hex("#c99a2e"),
  photo: 0.35,
  contrast: 0.85,
  brightness: -0.04,
  lensBoost: 0.55,
  trail: 0.3,
  scanlines: 0.05,
};

/** Each page turn gets this much scroll on wide screens. */
const TURN_SCREENS = 0.75;

/**
 * The Events, as a book you read. Wide screens show a two-page spread pinned to the screen;
 * scrolling turns the pages (with a snap so a page never rests half turned), and the corners,
 * the chapter tabs and the arrow keys glide to a page. Phones read one portrait page at a time
 * and swipe to turn, like a lookbook. Reduced motion shows the same spreads without turning.
 */
export function EventBook({ chapters, backdrop }: { chapters: EventChapter[]; backdrop: string }) {
  const sectionRef = useRef<HTMLElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const compact = useCompact();
  const reduce = useReducedMotion() ?? false;
  const pages = useMemo(() => buildPages(chapters), [chapters]);

  // Wide: leaf j carries pages 2j (front, right-hand) and 2j+1 (back, left-hand).
  // Compact: every page is its own leaf with a plain paper back.
  const leaves = compact ? pages.length : Math.ceil(pages.length / 2);
  const states = compact ? pages.length - 1 : leaves; // number of turns available

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start 74px", "end end"] });
  const smooth = useSpring(scrollYProgress, SCRUB_SPRING);
  const scrollTurn = useTransform(reduce ? scrollYProgress : smooth, (v) => v * states);
  const swipeTurn = useMotionValue(0);
  const turn = compact ? swipeTurn : scrollTurn;

  const [current, setCurrent] = useState(0);
  const [reach, setReach] = useState(2);
  useMotionValueEvent(turn, "change", (v) => {
    const s = Math.round(v);
    // Passing halfway re-renders the whole book (every page and its strip copies). As a
    // transition it no longer lands as one long task in the middle of a swipe.
    startTransition(() => {
      setCurrent(s);
      setReach((r) => Math.max(r, s + 2));
    });
  });
  useEffect(() => {
    setCurrent(Math.round(turn.get()));
  }, [turn]);

  useSectionSnap(
    sectionRef,
    Array.from({ length: states + 1 }, (_, i) => i / states),
    !compact && !reduce,
  );

  // The pages visible at a resting state.
  const visible = (state: number) => (compact ? [state] : [state * 2 - 1, state * 2]);
  const liveSet = new Set(visible(current));
  const label =
    pages[Math.max(0, Math.max(...visible(current).filter((p) => p >= 0 && p < pages.length)))]
      ?.label ?? null;

  // Tell the page counter which chapter is open, while the book is on screen.
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => setOnScreen(Boolean(entry?.isIntersecting)),
      { threshold: 0.4 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (onScreen) announceEventPage(label);
  }, [onScreen, label]);

  const goToState = useCallback(
    (state: number) => {
      const target = Math.max(0, Math.min(states, state));
      const section = sectionRef.current;
      if (!section) return;
      if (compact) {
        animate(swipeTurn, target, {
          type: "spring",
          stiffness: 70,
          damping: 16,
          restDelta: 0.001,
        });
        // Bring the book fully into view if it isn't.
        const rect = section.getBoundingClientRect();
        if (rect.top < 0 || rect.bottom > window.innerHeight)
          glidePageTo(rect.top + window.scrollY - 74);
      } else {
        glidePageTo(
          pinScrollY(section, target / states),
          640 + 120 * Math.min(4, Math.abs(target - turn.get())),
        );
      }
    },
    [compact, states, swipeTurn, turn],
  );
  const goToEvent = useCallback(
    // Event i's splash is page 2i+1: spread i+1 on wide screens, page 2i+1 on phones.
    (i: number) => goToState(compact ? 2 * i + 1 : i + 1),
    [compact, goToState],
  );

  // The contents and the page counter can send the reader straight to an event.
  useEffect(() => {
    const onGoto = (event: Event) => {
      const detail = (event as CustomEvent<JourneyGoto>).detail;
      if (detail.chapter !== "lb-events") return;
      const index = chapters.findIndex((e) => e.id === detail.event);
      const section = sectionRef.current;
      if (!section) return;
      if (index < 0) {
        if (compact) swipeTurn.set(0);
        glidePageTo(pinScrollY(section, 0), 900);
        return;
      }
      if (compact) {
        glidePageTo(section.getBoundingClientRect().top + window.scrollY - 74, 900);
        animate(swipeTurn, 2 * index + 1, { type: "spring", stiffness: 70, damping: 16 });
      } else {
        glidePageTo(pinScrollY(section, (index + 1) / states), 1000);
      }
    };
    window.addEventListener("lifebook:goto", onGoto);
    return () => window.removeEventListener("lifebook:goto", onGoto);
  }, [chapters, compact, states, swipeTurn]);

  // Arrow keys turn the page while the book fills the screen.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [role=dialog]")) return;
      const rect = sectionRef.current?.getBoundingClientRect();
      if (!rect || rect.top > window.innerHeight * 0.3 || rect.bottom < window.innerHeight * 0.7)
        return;
      event.preventDefault();
      goToState(Math.round(turn.get()) + (event.key === "ArrowRight" ? 1 : -1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goToState, turn]);

  // Drag a page like paper, on every screen size. The spot you grab stays under your pointer
  // and the page bends between it and the spine. Drag left to turn forward, right to bring the
  // last page back. Let go past halfway (or flick) and the turn completes; otherwise the page
  // falls back. Wide screens are driven by scroll, so the drag moves the scroll position in
  // step and holds the scrub spring to it; phones drive their own value. Vertical drags are
  // left alone so the page still scrolls.
  const drag = useRef<{
    id: number;
    /** The touch began on a button or link (a still touch is that control's tap). */
    onControl: boolean;
    x: number;
    y: number;
    axis: "x" | "y" | null;
    leaf: number;
    forward: boolean;
    /** Where on the page (0 spine, 1 outer edge) the pointer holds the paper. */
    grip: number;
    /** Pointer reach and paper position when the turn began (wide screens). */
    from: number;
    start: number;
    t: number;
    time: number;
    velocity: number;
  } | null>(null);
  const [grabbing, setGrabbing] = useState(false);
  const stripCount = compact ? STRIPS_COMPACT : STRIPS_WIDE;

  /** Pointer x in page widths from the spine (wide) or the page's left edge (phones). */
  const reachAt = (clientX: number) => {
    const rect = bookRef.current!.getBoundingClientRect();
    return compact
      ? (clientX - rect.left) / rect.width
      : (clientX - rect.left - rect.width / 2) / (rect.width / 2);
  };
  const pinned = () => {
    const rect = sectionRef.current?.getBoundingClientRect();
    return Boolean(rect && rect.top <= 76 && rect.bottom >= window.innerHeight - 2);
  };
  const setTurn = (value: number) => {
    const section = sectionRef.current;
    if (compact) swipeTurn.set(value);
    else if (section) {
      smooth.jump(value / states);
      window.scrollTo({ top: pinScrollY(section, value / states), behavior: "instant" });
    }
  };
  const settleTo = (target: number, velocity: number) => {
    const section = sectionRef.current;
    if (compact) {
      animate(swipeTurn, target, {
        type: "spring",
        stiffness: 120,
        damping: 20,
        velocity,
        restDelta: 0.001,
      });
    } else if (section) {
      // Move the scroll there at once; the scrub spring carries the page the rest of the way.
      window.scrollTo({ top: pinScrollY(section, target / states), behavior: "instant" });
    }
  };

  // After a sideways drag the browser still fires a click on whatever the finger lifted over
  // (often a chapter button on the contents page); swallow it so a swipe never opens a chapter.
  const swallowClickUntil = useRef(0);
  const onClickCapture = (event: React.MouseEvent) => {
    if (performance.now() > swallowClickUntil.current) return;
    swallowClickUntil.current = 0;
    event.preventDefault();
    event.stopPropagation();
  };

  const onPointerDown = (event: React.PointerEvent) => {
    if (reduce || (event.pointerType === "mouse" && event.button !== 0)) return;
    // Drags may start anywhere, buttons included: most of the contents page is chapter buttons,
    // and refusing to start there left swipes dead over it. A touch that doesn't move is still
    // a tap on the button; one that moves sideways turns the page and its click is swallowed.
    if ((event.target as HTMLElement).closest("input, select, textarea")) return;
    const onControl = Boolean((event.target as HTMLElement).closest("button, a"));
    drag.current = {
      id: event.pointerId,
      onControl,
      x: event.clientX,
      y: event.clientY,
      axis: null,
      leaf: -1,
      forward: true,
      grip: 1,
      from: 0,
      start: 0,
      t: 0,
      time: performance.now(),
      velocity: 0,
    };
  };
  const onPointerMove = (event: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId || !bookRef.current) return;
    const dx = event.clientX - d.x;
    const dy = event.clientY - d.y;
    if (!d.axis) {
      if (Math.hypot(dx, dy) < 6) return;
      d.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (d.axis === "y") return;
      // Wide screens only turn while the book fills the screen.
      if (!compact && !pinned()) {
        d.axis = "y";
        return;
      }
      swipeTurn.stop();
      stopGlide();
      const state = Math.round(turn.get());
      d.forward = dx < 0;
      d.leaf = d.forward ? state : state - 1;
      if (d.leaf < 0 || d.leaf >= states) d.leaf = -1;
      const startT = d.forward ? 0 : 1;
      const at = reachAt(d.x);
      // Hold the paper where it was grabbed, if the pointer is on the page that turns
      // (the right page going forward, the left page coming back). Otherwise hold its edge.
      const onLeaf = d.forward ? at > 0 : !compact && at < 0;
      d.grip = onLeaf ? Math.min(1, Math.max(0.2, Math.abs(at))) : 1;
      d.from = at;
      d.start = pointReach(startT, d.grip, stripCount);
      d.t = startT;
      setGrabbing(true);
      try {
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      } catch {
        /* the pointer is already gone; move events still arrive */
      }
    }
    if (d.axis !== "x" || d.leaf < 0) return;
    const t = compact
      ? swipeProgress(event.clientX - d.x, d.forward, bookRef.current.offsetWidth)
      : tForPoint(d.start + reachAt(event.clientX) - d.from, d.grip, stripCount);
    const now = performance.now();
    const dt = now - d.time;
    if (dt > 0) d.velocity = d.velocity * 0.4 + ((t - d.t) / dt) * 0.6;
    d.t = t;
    d.time = now;
    setTurn(d.leaf + t);
  };
  const onPointerUp = (event: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    const book = bookRef.current;
    if (!d || !book) return;
    if (d.axis === "x") {
      setGrabbing(false);
      swallowClickUntil.current = performance.now() + 350;
      if (d.leaf < 0) return;
      // Progress towards finishing this turn, and how fast it was heading there (per ms).
      const progress = d.forward ? d.t : 1 - d.t;
      const stale = performance.now() - d.time > 90;
      const flick = stale ? 0 : d.forward ? d.velocity : -d.velocity;
      const commit = flick > 0.0012 ? true : flick < -0.0012 ? false : progress > 0.5;
      const t = d.forward === commit ? 1 : 0;
      settleTo(d.leaf + t, stale ? 0 : d.velocity * 1000);
      return;
    }
    // A tap on a phone: right side goes forward, left side goes back.
    if (d.axis === null && compact && !d.onControl) {
      const rect = book.getBoundingClientRect();
      const at = (event.clientX - rect.left) / rect.width;
      if (at > 0.72) goToState(Math.round(swipeTurn.get()) + 1);
      else if (at < 0.28) goToState(Math.round(swipeTurn.get()) - 1);
    }
  };
  const onPointerCancel = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.axis !== "x") return;
    setGrabbing(false);
    if (d.leaf >= 0) settleTo(d.leaf + (d.forward ? 0 : 1), 0);
  };

  const [galleryId, setGalleryId] = useState<string | null>(null);
  const closeGallery = useCallback(() => setGalleryId(null), []);
  const galleryEvent = chapters.find((e) => e.id === galleryId);

  const ctxFor = (pageIndex: number): PageCtx => ({
    live: liveSet.has(pageIndex),
    near: pageIndex <= (compact ? reach + 1 : reach * 2 + 2),
    openGallery: setGalleryId,
    goToEvent,
  });

  const renderPage = (pageIndex: number, still = false) => {
    const page = pages[pageIndex];
    if (!page) return <div className="lb-blank lb-blank--endpaper" />;
    const ctx = ctxFor(pageIndex);
    return page.render(still ? { ...ctx, live: false } : ctx);
  };
  const folio = (pageIndex: number, side: "left" | "right") =>
    pageIndex >= 0 && pageIndex < pages.length ? (
      <span className={`lb-folio lb-folio--${side}`}>{pageIndex + 4}</span>
    ) : null;
  const strips = compact ? STRIPS_COMPACT : STRIPS_WIDE;

  const leafNodes = Array.from({ length: leaves }, (_, j) => {
    const frontIndex = compact ? j : j * 2;
    const backIndex = compact ? -1 : j * 2 + 1;
    const back = (still: boolean) =>
      backIndex >= 0 ? (
        <>
          {renderPage(backIndex, still)}
          {folio(backIndex, "left")}
        </>
      ) : (
        <div className="lb-blank" />
      );
    return (
      <Leaf
        key={`${compact ? "c" : "w"}-${j}`}
        index={j}
        turn={turn}
        strips={strips}
        front={
          <>
            {renderPage(frontIndex)}
            {folio(frontIndex, "right")}
          </>
        }
        back={back(false)}
        frontStill={
          <>
            {renderPage(frontIndex, true)}
            {folio(frontIndex, "right")}
          </>
        }
        backStill={back(true)}
      />
    );
  });

  // The turning page casts a soft shadow just past its outer edge onto the page beneath.
  const castRef = useRef<HTMLSpanElement>(null);
  useMotionValueEvent(turn, "change", (v) => {
    const cast = castRef.current;
    if (!cast) return;
    const t = v - Math.floor(v);
    if (reduce || t < LANDED || t > 1 - LANDED) {
      cast.style.opacity = "0";
      return;
    }
    const reach = edgeReach(t, strips);
    const over = reach >= 0 ? "right" : "left";
    cast.dataset.side = over;
    cast.style.left = `${reach * 100}%`;
    cast.style.opacity = (Math.sin(Math.PI * t) * (compact && over === "left" ? 0 : 1)).toFixed(3);
  });

  // Chapter tabs: on phones the row is much wider than the screen. Fade whichever edge has
  // more tabs past it, and slide the active tab into view (the row only, never the page).
  const tabsRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const tabs = tabsRef.current;
    if (!tabs) return;
    const edges = () => {
      tabs.toggleAttribute("data-more-left", tabs.scrollLeft > 4);
      tabs.toggleAttribute(
        "data-more-right",
        tabs.scrollLeft + tabs.clientWidth < tabs.scrollWidth - 4,
      );
    };
    edges();
    tabs.addEventListener("scroll", edges, { passive: true });
    window.addEventListener("resize", edges);
    return () => {
      tabs.removeEventListener("scroll", edges);
      window.removeEventListener("resize", edges);
    };
  }, []);
  useEffect(() => {
    const tabs = tabsRef.current;
    const active = tabs?.querySelector<HTMLElement>("[aria-current]");
    if (!tabs || !active || tabs.scrollWidth <= tabs.clientWidth) return;
    const left = active.offsetLeft - (tabs.clientWidth - active.offsetWidth) / 2;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    tabs.scrollTo({ left, behavior: reduce ? "instant" : "smooth" });
  }, [current]);

  const atStart = current <= 0;
  const atEnd = current >= states;
  const shownPages = visible(current).filter((p) => p >= 0 && p < pages.length);

  return (
    <section
      data-reveal="self"
      ref={sectionRef}
      id="lb-events"
      className="lb-events"
      data-mode={reduce ? "still" : compact ? "swipe" : "scroll"}
      data-chapter="Our Moments"
      style={
        !compact && !reduce
          ? { height: `calc((100svh - 74px) + ${states} * ${TURN_SCREENS * 100}svh)` }
          : undefined
      }
      aria-labelledby="lb-events-title"
      aria-roledescription="book"
    >
      <h2 id="lb-events-title" className="sr-only">
        Our Moments
      </h2>

      {reduce ? (
        <div className="lb-events__still">
          {Array.from({ length: Math.ceil(pages.length / 2) + 1 }, (_, s) => {
            const pair = compact ? [s] : [s * 2 - 1, s * 2];
            return (
              <div key={s} className="lb-events__spread">
                {pair
                  .filter((p) => p >= 0 && p < pages.length)
                  .map((p) => (
                    <div key={p} className="lb-events__page lb-paper">
                      {pages[p]!.render({ ...ctxFor(p), near: true, live: false })}
                    </div>
                  ))}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="lb-events__pin">
          {/* Retro dithered backdrop: a lens follows the pointer, and drifts by itself on phones. */}
          <RetroDither
            src={sameOrigin(backdrop)}
            {...DITHER_LOOK}
            pixelSize={compact ? 2 : 3}
            radius={compact ? 100 : 150}
          />
          <nav ref={tabsRef} className="lb-tabs" aria-label="Event chapters">
            {chapters.map((event, i) => {
              const active = compact
                ? current === 2 * i + 1 || current === 2 * i + 2
                : current === i + 1;
              return (
                <button
                  key={event.id}
                  type="button"
                  className="lb-tabs__tab"
                  data-accent={event.accent}
                  aria-current={active || undefined}
                  onClick={() => goToEvent(i)}
                >
                  {event.short}
                </button>
              );
            })}
          </nav>

          <div
            ref={bookRef}
            className="lb-book"
            data-at-start={atStart || undefined}
            data-at-end={atEnd || undefined}
            data-grabbing={grabbing || undefined}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            onClickCapture={onClickCapture}
          >
            <div className="lb-book__board lb-book__board--left" aria-hidden="true">
              <span className="lb-book__plate">
                <small>This book is incomplete</small>
                <strong>without you</strong>
                <small>KP2 Comic</small>
              </span>
            </div>
            <div className="lb-book__board lb-book__board--right" aria-hidden="true">
              <span>KP2</span>
            </div>
            <div className="lb-book__leaves">
              {leafNodes}
              <span ref={castRef} className="lb-book__cast" aria-hidden="true" />
            </div>
            <span className="lb-book__gutter" aria-hidden="true" />
            {!compact ? (
              <>
                <button
                  type="button"
                  className="lb-corner lb-corner--next"
                  onClick={() => goToState(current + 1)}
                  disabled={atEnd}
                  aria-label="Next page"
                />
                <button
                  type="button"
                  className="lb-corner lb-corner--prev"
                  onClick={() => goToState(current - 1)}
                  disabled={atStart}
                  aria-label="Previous page"
                />
              </>
            ) : null}
          </div>

          <div className="lb-book__controls">
            <button
              type="button"
              className="lb-button lb-button--square"
              onClick={() => goToState(current - 1)}
              disabled={atStart}
              aria-label="Previous page"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                arrow_back
              </span>
            </button>
            <p className="lb-book__counter" aria-live="polite">
              <span className="sr-only">Showing </span>
              {shownPages.length ? `Pg ${shownPages.map((p) => p + 4).join("–")}` : "Cover"}
              <span className="lb-book__counter-label"> · {label ?? "Our Moments"}</span>
            </p>
            <button
              type="button"
              className="lb-button lb-button--square"
              onClick={() => goToState(current + 1)}
              disabled={atEnd}
              aria-label="Next page"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </div>
        </div>
      )}

      {galleryEvent ? (
        <ComicGallery
          title={galleryEvent.title}
          photos={galleryEvent.gallery}
          onClose={closeGallery}
        />
      ) : null}
    </section>
  );
}
