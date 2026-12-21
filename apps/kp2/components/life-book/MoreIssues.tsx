"use client";

import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useCallback, useEffect, useState, useRef, type CSSProperties } from "react";
import { ComicGallery } from "@/components/ComicGallery";
import type { ExtraIssue } from "./data";
import { SCRUB_SPRING, cdn, useCompact } from "./motion";

/** A drag this far (px) is a spin, not a tap on a cover. */
const DRAG_SLOP = 6;
/** How long a flick keeps the ring coasting, roughly (the time constant of its slow-down). */
const COAST_SECONDS = 0.35;

/** Desktop ring: a wider spread and slightly larger covers than phones, fitted to the window. */
const DESKTOP_RING = {
  /**
   * Every desktop draws the same ring, just scaled: the radius and the perspective are fixed
   * multiples of the card width (the look tuned at 1440×900: 260px cards, 360px radius, 1500px
   * perspective), so the gaps and the depth look identical on every screen.
   */
  radius: 1.38,
  perspective: 5.8,
  cardMin: 200,
  cardMax: 340,
  /** The ring (about 3.8 card widths across) may use at most this share of the window width. */
  maxWidthShare: 0.9,
  /** Header, heading and breathing room above and below the ring, in px. */
  chrome: 74 + 340,
  /** How far the ring is pushed back, as a share of its radius. */
  depth: 0.7,
  /** How much each cover turns back towards the viewer, as a share of its ring angle. */
  face: 0.5,
};

/** Window size, 0×0 until mounted so the server and first client render agree. */
function useViewport() {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const measure = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  return size;
}

/**
 * More adventures: the rest of the year's stories as a ring of comic covers that turns as you
 * scroll (scroll rotation), tipping towards you on the way in. The ring can also be dragged:
 * it follows the pointer and carries on with the flick's momentum, stopping wherever it slows
 * down (no snapping to a cover). Each cover opens its photos. Reduced motion lays the covers out as a rack instead.
 */
export function MoreIssues({ issues }: { issues: ExtraIssue[] }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion() ?? false;
  const compact = useCompact();
  const count = issues.length;
  const step = 360 / count;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 74px", "end end"] });
  const smooth = useSpring(scrollYProgress, SCRUB_SPRING);

  // One full turn, plus a little, across the pin; dragging adds its own turn on top.
  // Phones: the section scrolls past like any other and the ring only turns when swiped, so
  // scroll-linked motion is held still there (a resting tilt, no spin).
  const scrollSpin = useTransform(smooth, [0, 1], compact ? [0, 0] : [18, -360 - 18 + step]);
  const dragSpin = useMotionValue(0);
  const spin = useTransform(() => scrollSpin.get() + dragSpin.get());
  const tilt = useTransform(smooth, [0, 0.25, 1], compact ? [-6, -6, -6] : [-24, -8, -6]);
  const lift = useTransform(smooth, [0, 0.25], compact ? [0, 0] : [120, 0]);
  const titleScale = useTransform(smooth, [0, 0.2], compact ? [1, 1] : [0.7, 1]);
  const [front, setFront] = useState(0);
  useMotionValueEvent(spin, "change", (deg) => {
    setFront(((Math.round(-deg / step) % count) + count) % count);
  });

  const [openId, setOpenId] = useState<string | null>(null);
  const close = useCallback(() => setOpenId(null), []);
  const open = issues.find((issue) => issue.id === openId);

  // Desktop cards grow with the window so the ring fills more of the width, but never so tall
  // that the ring and heading stop fitting the pinned screen. Phones keep their 150px cards.
  const viewport = useViewport();
  // Desktop: the card size is the one dial; everything else is a fixed multiple of it. It is
  // set by whichever is tighter, the window height (so the front cover fits under the heading)
  // or the window width (so the whole ring fits across).
  const ringAcross = 2 * DESKTOP_RING.radius + 1; // ring width, in card widths
  const cardW = compact
    ? 150
    : Math.round(
        Math.max(
          DESKTOP_RING.cardMin,
          Math.min(
            DESKTOP_RING.cardMax,
            (viewport.height - DESKTOP_RING.chrome) / 1.75,
            (viewport.width * DESKTOP_RING.maxWidthShare) / ringAcross,
          ),
        ),
      );
  // Phones: a snug ring, with just enough radius for the covers to sit side by side.
  const snug = Math.round((cardW / 2 / Math.tan(Math.PI / count)) * 1.18);
  const radius = compact ? snug : Math.round(cardW * DESKTOP_RING.radius);
  const perspective = compact ? undefined : `${Math.round(cardW * DESKTOP_RING.perspective)}px`;
  // Desktop pushes the ring part of the way back, so the front cover isn't magnified towards
  // the viewer (and clipped at the bottom) while the side covers stay a good size.
  const ringDepth = compact ? 0 : -Math.round(radius * DESKTOP_RING.depth);
  // Desktop covers turn partly back towards the viewer, so the side covers show more of their
  // face and the ring reads wider (a cover-flow feel). Phones keep covers square to the ring.
  const face = compact ? 0 : DESKTOP_RING.face;
  // Degrees per pixel, so the front cover keeps up with the finger as it moves.
  const degPerPx = (180 / (Math.PI * radius)) * 1.1;

  // Drag to spin. Horizontal drags turn the ring; vertical ones are left to scroll the page.
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    from: number;
    axis: "x" | "y" | null;
    lastX: number;
    lastT: number;
    velocity: number;
  } | null>(null);
  const [dragging, setDragging] = useState(false);
  const swallowClickUntil = useRef(0);

  const onPointerDown = (event: React.PointerEvent) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragSpin.stop();
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      from: dragSpin.get(),
      axis: null,
      lastX: event.clientX,
      lastT: performance.now(),
      velocity: 0,
    };
  };
  const onPointerMove = (event: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    const dx = event.clientX - d.x;
    const dy = event.clientY - d.y;
    if (!d.axis && Math.hypot(dx, dy) > DRAG_SLOP) {
      d.axis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      if (d.axis === "x") {
        setDragging(true);
        try {
          (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
        } catch {
          /* the pointer is already gone; move events still arrive */
        }
      }
    }
    if (d.axis !== "x") return;
    dragSpin.set(d.from + dx * degPerPx);
    const now = performance.now();
    const dt = now - d.lastT;
    if (dt > 0) d.velocity = d.velocity * 0.4 + ((event.clientX - d.lastX) / dt) * 0.6;
    d.lastX = event.clientX;
    d.lastT = now;
  };
  const onPointerEnd = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.axis !== "x") return;
    setDragging(false);
    // The pointer stops before it lifts; an old reading is not a flick.
    const stale = performance.now() - d.lastT > 80;
    swallowClickUntil.current = performance.now() + 350;
    // No snapping: the ring stays where it is let go, or coasts on the flick's momentum and
    // slows to a stop wherever that takes it (capped at a turn and a half).
    const velocity = stale ? 0 : d.velocity * degPerPx * 1000; // deg/s
    if (Math.abs(velocity) < 5) return;
    const coast = Math.max(-540, Math.min(540, velocity * COAST_SECONDS));
    // A critically damped spring with ω = 1 / COAST_SECONDS, started at the flick's speed, is
    // a pure exponential slow-down onto exactly that point: no bounce, no jump in speed.
    const omega = 1 / COAST_SECONDS;
    animate(dragSpin, dragSpin.get() + coast, {
      type: "spring",
      velocity: coast * omega,
      stiffness: omega * omega,
      damping: 2 * omega,
      mass: 1,
      restDelta: 0.05,
    });
  };
  // A drag that ends over a cover would otherwise open it.
  const onClickCapture = (event: React.MouseEvent) => {
    if (performance.now() > swallowClickUntil.current) return;
    swallowClickUntil.current = 0;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <section
      data-reveal="self"
      ref={ref}
      id="lb-more"
      className="lb-more"
      data-still={reduce || undefined}
      data-swipe={(compact && !reduce) || undefined}
      data-chapter="More adventures"
      aria-labelledby="lb-more-title"
      style={{ "--card-w": `${cardW}px` } as CSSProperties}
    >
      <div className="lb-more__pin">
        <span className="lb-more__rays" aria-hidden="true" />
        <motion.div className="lb-more__head" style={reduce ? undefined : { scale: titleScale }}>
          <p className="lb-caption">Chapter 3</p>
          <h2 id="lb-more-title" className="lb-more__title">
            More <span>adventures</span>
          </h2>
          <p className="lb-more__lede">
            One book can’t hold it all.{" "}
            {reduce
              ? "Pick an issue."
              : compact
                ? "Swipe to spin, tap a cover to open it."
                : "Drag to spin, tap a cover to open it."}
          </p>
        </motion.div>

        {reduce ? (
          <ul className="lb-more__rack">
            {issues.map((issue, i) => (
              <li key={issue.id}>
                <IssueCard issue={issue} number={i + 1} onOpen={setOpenId} />
              </li>
            ))}
          </ul>
        ) : (
          <motion.div
            className="lb-more__stage"
            data-dragging={dragging || undefined}
            style={{ y: lift, perspective }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            onClickCapture={onClickCapture}
          >
            <motion.ul
              className="lb-more__ring"
              style={{ z: ringDepth, rotateX: tilt, rotateY: spin }}
            >
              {issues.map((issue, i) => (
                <RingSlot
                  key={issue.id}
                  angle={step * i}
                  radius={radius}
                  face={face}
                  spin={spin}
                  front={i === front}
                >
                  <IssueCard issue={issue} number={i + 1} onOpen={setOpenId} />
                </RingSlot>
              ))}
            </motion.ul>
            <span className="lb-more__floor" aria-hidden="true" />
          </motion.div>
        )}
      </div>
      {open ? <ComicGallery title={open.title} photos={open.gallery} onClose={close} /> : null}
    </section>
  );
}

/**
 * One cover on the ring. `face` turns it back towards the viewer by a share of its current
 * angle from the front (wrapped to ±180°), so a cover arriving at the front always ends up
 * square on, while the side covers show more of their face.
 */
function RingSlot({
  angle,
  radius,
  face,
  spin,
  front,
  children,
}: {
  angle: number;
  radius: number;
  face: number;
  spin: MotionValue<number>;
  front: boolean;
  children: React.ReactNode;
}) {
  const transform = useTransform(spin, (s) => {
    const fromFront = ((((s + angle) % 360) + 540) % 360) - 180;
    return `rotateY(${angle}deg) translateZ(${radius}px) rotateY(${-fromFront * face}deg)`;
  });
  // With covers turned towards the viewer, the ones round the back would peek out from behind
  // the side covers; fade them out as they pass 100–125° from the front (desktop only).
  const opacity = useTransform(spin, (s) => {
    if (!face) return 1;
    const away = Math.abs(((((s + angle) % 360) + 540) % 360) - 180);
    return Math.min(1, Math.max(0, (125 - away) / 25));
  });
  return (
    <motion.li
      className="lb-more__slot"
      data-front={front || undefined}
      style={{ transform, opacity }}
    >
      {children}
    </motion.li>
  );
}

function IssueCard({
  issue,
  number,
  onOpen,
}: {
  issue: ExtraIssue;
  number: number;
  onOpen: (id: string) => void;
}) {
  return (
    <button
      type="button"
      className="lb-issue"
      disabled={!issue.gallery.length}
      onClick={() => onOpen(issue.id)}
    >
      <span className="lb-issue__mast">
        <span>KP2 Comics</span>
        <span>#{String(number).padStart(2, "0")}</span>
      </span>
      <span className="lb-issue__art">
        <img
          src={cdn(issue.cover.src, 440)}
          alt=""
          draggable={false}
          loading="lazy"
          decoding="async"
          style={issue.cover.position ? { objectPosition: issue.cover.position } : undefined}
        />
      </span>
      <span className="lb-issue__title">{issue.title}</span>
      <span className="lb-issue__line">{issue.line}</span>
      {issue.gallery.length ? <span className="sr-only">. Open photos.</span> : null}
    </button>
  );
}
