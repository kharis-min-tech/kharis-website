/**
 * Homepage hero: a spotlight of portrait photographs that cycles on its own.
 *
 * One card held in the middle at full size, its neighbours tucked and
 * tilted behind it on either side. It advances by itself every few seconds,
 * and hovering or pressing a card brings that one forward instead.
 *
 * It replaced a band hero, which ran a curved strip of wide tiles through
 * the middle of the panel. That one has been deleted along with the /lab
 * workbench the two were compared in; it is in the history if it is ever
 * wanted back.
 *
 * HOW THE COMPOSITION WORKS
 * -------------------------
 * The band could hang its copy above and below itself because it only
 * crossed the middle of the panel. A rail of tall cards fills the panel, so
 * there is nowhere in the middle for copy to sit: the headline takes its own
 * row at the top and the rail takes the rest. The type is still the page's
 * own ink on the page's own surface, with no scrim and no shadow - which was
 * the point of the band layout and is worth keeping whatever is under it.
 *
 * MAKING IT CYCLE, WITHOUT TOUCHING THE VENDORED FILE
 * ---------------------------------------------------
 * The component has no autoplay. It does have keyboard control on its root -
 * ArrowRight advances, ArrowLeft goes back, Home and End jump to the ends -
 * so a cycle is a timer dispatching the key it already listens for. That is
 * its public behaviour rather than its internals, which means it survives
 * re-fetching the source; a patch to a minified file is a patch to re-apply
 * every time.
 *
 * It stops when nobody can see it or is using it: off screen, in a
 * background tab, under the pointer, or under a motion preference. The last
 * two matter most - the component selects on hover, so a rail that kept
 * advancing would be fighting the visitor for the card they just aimed at.
 *
 * ONE THING THE BAND HAD THAT THIS DOES NOT
 * -----------------------------------------
 * Video. `HERO_SLIDES` holds one clip; the component takes images only, so
 * the clip shows as its poster frame. The band played it inline.
 *
 * It used to be two things. The other was continuous motion: this stepped
 * from one photograph to the next in seven tenths of a second and then sat
 * on it for two and a half, which reads as a slideshow clicking over rather
 * than a hero that is alive - "statically moving" was the phrase. It glides
 * now. See GLIDE_S and HOLD_MS.
 */
"use client";

import dynamic from "next/dynamic";
import Image from "@/components/SiteImage";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { HeroHeadline } from "./HeroHeadline";
import { HERO_SLIDES, type HeroSlide } from "@/lib/hero-media";
import { cdnImage } from "@/lib/image-cdn";
import { getSiteTheme, subscribeSiteTheme } from "@/lib/theme";
import { useHeroSize } from "@/lib/use-hero-size";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import "./rail-hero.css";

const PortraitRail = dynamic(() => import("@/vendor/framer/PortraitRail.js"), {
  ssr: false,
  loading: () => null,
});

/**
 * How long the rail takes to carry one photograph into the middle.
 *
 * This is the component's `duration`, and despite the name it is not a
 * duration it plays to: it is the only knob on the spring the cards move
 * on. The file derives `speed = 0.7 / duration` and then `stiffness =
 * 150 * speed^2`, `damping = 27 * speed`, which holds the damping ratio at
 * 1.1 whatever this is set to - overdamped, so it never overshoots - and
 * scales the natural frequency inversely. The useful consequence: the
 * settling time comes out as very nearly this number of seconds, so the
 * knob reads as "how long a move takes" even though it is really
 * "how slack the spring is".
 *
 * At its default of 0.7 a move is over before the eye has followed it. At
 * this the cards are visibly travelling the whole time.
 */
const GLIDE_S = 2.2;

/**
 * How often the next photograph is called for.
 *
 * Deliberately SHORTER than the glide. A spring approaches its target
 * asymptotically - the last few percent of the travel is slow enough to
 * read as stopped - so firing on the settle would still give a beat of
 * stillness between every pair of photographs, which is the thing being
 * fixed here. Re-targeting a little early instead means the spring is
 * always chasing: it never arrives, never rests, and the rail simply
 * drifts.
 *
 * Not much shorter, though. The lag it buys is the gap between where a
 * card IS and where its index says it should be, and the component paints
 * the middle card brighter the moment the index changes, over 0.35s,
 * regardless of this. Too much overlap and the bright card is visibly not
 * the one in the middle. 300ms of overlap keeps the outstanding travel at
 * a few percent of a card, which is nothing to look at.
 */
const HOLD_MS = 1900;

/**
 * The photograph the hero opens on.
 *
 * The rail holds its FIRST card in the middle - its selected index starts at
 * zero - so "which picture is in the middle on arrival" is the same question
 * as "which picture is first". The list is rotated to begin here rather than
 * having this one pulled to the front, so every photograph keeps the
 * neighbours it was given in `HERO_SLIDES`.
 *
 * Matched on the slide's own source rather than its position, so reordering
 * or inserting slides cannot quietly change which one opens. If the slide
 * ever goes, the list is simply dealt from the top again.
 */
const OPENING_SLIDE =
  "https://images.kharis.org/site-images/main/aee6ab0aae266c72/hero/easter-pastor-david.jpg";

/**
 * Its colours are inline styles, not custom properties, so they cannot
 * follow a theme on their own - they have to be handed over again when the
 * theme changes. These are the same inks the rest of the site uses in each.
 */
const INK = {
  light: { text: "#1c1c1f", muted: "#5c5468", accent: "#630ed4" },
  dark: { text: "#f3f0f7", muted: "#bda9d6", accent: "#ffde59" },
} as const;

/** A video tile falls back to its poster; a slide with no picture is dropped. */
function toCard(slide: HeroSlide) {
  const src = slide.type === "video" ? slide.poster : slide.src;
  if (!src) return null;
  return {
    /* Only ever read back as the card's accessible name, which is why the
       alt text does for it. Nothing is printed on the cards. */
    name: slide.alt ?? "",
    role: "",
    bio: "",
    image: { src: cdnImage(src, { width: 720, height: 960, fit: "cover" }), alt: slide.alt ?? "" },
    link: "",
    newTab: false,
  };
}

/**
 * `slides` is the Content Studio hero list when editors have saved one, and
 * `HERO_SLIDES` when they have not. The rail is a client component, so the
 * list is resolved on the server by the route and handed down rather than
 * read from the module here.
 */
export function RailHero({ slides = HERO_SLIDES }: { slides?: HeroSlide[] }) {
  const railRef = useRef<HTMLDivElement>(null);
  const theme = useSyncExternalStore(subscribeSiteTheme, getSiteTheme, () => "light" as const);
  const reduced = usePrefersReducedMotion();
  /**
   * Whether the rail has had its first layout and may now animate.
   *
   * It snaps its FIRST pose and springs every one after it, so any size
   * that lands late is not a correction, it is half a second of the cards
   * stretching themselves into place while you watch. Two of those landed
   * late: ours, because the card is measured off the page, and its own,
   * because it starts from a 1036px guess at its width and corrects that in
   * an effect - which is to say after the first paint, and in practice some
   * 230ms after it.
   *
   * Rather than race that, the rail is held at nothing until it has stopped
   * resizing itself and then faded in. Measured on a fresh mount: eleven
   * size changes, none of them at an opacity above zero.
   */
  const [settled, setSettled] = useState(false);

  /* Its own defaults are 270x340, which is a card on a page rather than the
     hero of one. Sized off the row the rail has to live in - not off the
     panel, which the card would then be inflating - keeping its own 0.79
     aspect. The component reserves 54px under the cards whatever else is
     showing, so the fraction leaves that much and a little air. It takes 12
     items at most, so the list is cut rather than left to be ignored. */
  const card = useHeroSize(railRef, { aspect: 270 / 340, fraction: 0.86, min: 210, max: 640 });
  const members = useMemo(() => {
    const open = slides.findIndex((slide) => slide.src === OPENING_SLIDE);
    const dealt = open < 0 ? slides : [...slides.slice(open), ...slides.slice(0, open)];
    return dealt
      .map(toCard)
      .filter((card) => card !== null)
      .slice(0, 12);
  }, [slides]);

  /* -- The cycle --------------------------------------------------- */

  useEffect(() => {
    const host = railRef.current;
    if (!host || reduced) return;

    let hovered = false;
    let onScreen = true;
    let timer: number | null = null;

    const advance = () => {
      /* Looked up each time rather than held: the component arrives on its
         own schedule, because it is imported lazily. Until it does, this is
         a no-op rather than a crash. */
      host
        .querySelector<HTMLElement>(".ds-portraits")
        ?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    };

    const sync = () => {
      const run = onScreen && !hovered && document.visibilityState === "visible";
      if (run && timer === null) timer = window.setInterval(advance, HOLD_MS);
      if (!run && timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    const onEnter = () => {
      hovered = true;
      sync();
    };
    const onLeave = () => {
      hovered = false;
      sync();
    };
    host.addEventListener("pointerenter", onEnter);
    host.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", sync);

    /* Nothing here is worth a timer once the hero has scrolled away. */
    const watcher = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        sync();
      },
      { threshold: 0.15 },
    );
    watcher.observe(host);
    sync();

    return () => {
      host.removeEventListener("pointerenter", onEnter);
      host.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", sync);
      watcher.disconnect();
      if (timer !== null) window.clearInterval(timer);
    };
  }, [reduced]);

  /* Settled means "a card has stopped changing size", watched rather than
     counted.

     Two earlier versions of this counted frames instead and both were
     wrong, because the thing being waited for does not keep to a schedule:
     the rail is imported lazily so it mounts whenever the chunk lands, and
     its width correction arrives a further ~230ms after its first paint,
     not the frame or two that seemed reasonable. Counting frames meant the
     beat was spent before the correction, so it sprang after all.

     Watching the rendered card is the thing we actually care about and owes
     nothing to how the component is built: when its width has held still
     for a few frames, whatever had to land has landed. The budget is there
     so a rail that never arrives does not hold a frame loop open for the
     life of the page. */
  useEffect(() => {
    if (!card.measured) return;
    const host = railRef.current;
    if (!host) return;

    let frame = 0;
    let stable = 0;
    let last = -1;
    let budget = 240;

    const look = () => {
      const shown = host.querySelector(".pr-picture");
      const width = shown ? Math.round(shown.getBoundingClientRect().width) : -1;
      stable = width > 0 && width === last ? stable + 1 : 0;
      last = width;

      if (stable >= 4 || budget-- <= 0) {
        setSettled(true);
        return;
      }
      frame = requestAnimationFrame(look);
    };

    frame = requestAnimationFrame(look);
    return () => cancelAnimationFrame(frame);
  }, [card.measured]);

  /* The page below the hero is held at opacity 0 until something raises
     this. The band hero used to be the thing that raised it, and when this
     took the hero's place a first-time visitor - anyone without the intro
     already marked seen - was left looking at a blank page under it. */
  useEffect(() => {
    document.documentElement.classList.add("hero-ready");
    return () => {
      document.documentElement.classList.remove("hero-ready");
    };
  }, []);

  const ink = INK[theme === "dark" ? "dark" : "light"];

  return (
    <section id="top" className="rail-hero">
      <div className="rail-hero__panel">
        <div className="rail-hero__copy">
          <h1 className="sr-only">Welcome to Kharis</h1>
          <HeroHeadline />
        </div>

        {/* Held invisible until it has stopped resizing itself, then
            faded in. The correction is a snap rather than a glide (see the
            duration below), but a snap is still a jump if you are watching
            it, and there is nothing to watch here that is worth watching:
            the headline is already typing in beside it. */}
        <div className="rail-hero__rail" ref={railRef} data-settled={settled ? "true" : "false"}>
          {members[0] && (
            <div className="rail-hero__poster" aria-hidden>
              <div>
                <Image
                  src={members[0].image.src}
                  alt=""
                  fill
                  unoptimized
                  loading="eager"
                  fetchPriority="high"
                />
              </div>
            </div>
          )}
          {card.measured && (
            <PortraitRail
              members={members}
              /* Its own defaults, except the ones the page has an opinion
               about: the surface it sits on, the inks on it, square corners
               like everything else here, no padding of its own because the
               panel already holds the margins, and the size of a card.
               `label` is not passed - the only thing that draws it is the
               console under the cards, and that is hidden. */
              layout="Spotlight"
              hoverSelect
              details={false}
              monochrome={false}
              background="transparent"
              text={ink.text}
              muted={ink.muted}
              accent={ink.accent}
              radius="0"
              padding="0px"
              cardWidth={card.width}
              cardHeight={card.height}
              gap={12}
              depth={2}
              duration={reduced ? 0 : GLIDE_S}
              style={{}}
            />
          )}
        </div>
      </div>
    </section>
  );
}
