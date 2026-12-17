"use client";

import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { useCallback, useEffect, useState, useRef, type CSSProperties } from "react";
import { ComicGallery } from "@/components/ComicGallery";
import type { ExtraIssue } from "./data";
import { SCRUB_SPRING, cdn, useCompact } from "./motion";

/** A drag this far (px) is a spin, not a tap on a cover. */
const DRAG_SLOP = 6;

/**
 * More adventures: the rest of the year's stories as a ring of comic covers that turns as you
 * scroll (scroll rotation), tipping towards you on the way in. The ring can also be dragged:
 * it follows the pointer, carries on with the flick's momentum and settles with a cover facing
 * front. Each cover opens its photos. Reduced motion lays the covers out as a rack instead.
 */
export function MoreIssues({ issues }: { issues: ExtraIssue[] }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion() ?? false;
  const compact = useCompact();
  const inView = useInView(ref, { once: true, amount: 0.45 });
  const introduced = useRef(false);
  const [showHint, setShowHint] = useState(false);
  const count = issues.length;
  const step = 360 / count;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 74px", "end end"] });
  const smooth = useSpring(scrollYProgress, SCRUB_SPRING);

  // One full turn, plus a little, across the pin; dragging adds its own turn on top.
  // Phones: the section scrolls past like any other and the ring only turns when swiped, so
  // scroll-linked motion is held still there (a resting tilt, no spin).
  const scrollSpin = useTransform(smooth, [0, 1], compact ? [0, 0] : [18, -360 - 18 + step]);
  const dragSpin = useMotionValue(0);
  useEffect(() => {
    if (!compact || reduce || !inView || introduced.current || issues.length < 2) return;
    introduced.current = true;
    setShowHint(true);
    const animation = animate(dragSpin, -360, { duration: 3.2, delay: 0.35, ease: "easeInOut" });
    const timer = window.setTimeout(() => setShowHint(false), 4800);
    return () => {
      animation.stop();
      window.clearTimeout(timer);
    };
  }, [compact, reduce, inView, dragSpin, issues.length]);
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

  const cardW = compact ? 150 : 220;
  const radius = Math.round((cardW / 2 / Math.tan(Math.PI / count)) * 1.18);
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
    setShowHint(false);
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
    // Coast on the flick's momentum (capped at a turn and a half), then land with a cover
    // square to the front, wherever scrolling has put the ring.
    const velocity = stale ? 0 : d.velocity * degPerPx * 1000; // deg/s
    const coast = Math.max(-540, Math.min(540, velocity * 0.35));
    const total = scrollSpin.get() + dragSpin.get() + coast;
    const target = Math.round(total / step) * step - scrollSpin.get();
    animate(dragSpin, target, { type: "spring", velocity, stiffness: 90, damping: 20 });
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
            style={{ y: lift }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            onClickCapture={onClickCapture}
          >
            <motion.ul className="lb-more__ring" style={{ rotateX: tilt, rotateY: spin }}>
              {issues.map((issue, i) => (
                <li
                  key={issue.id}
                  className="lb-more__slot"
                  data-front={i === front || undefined}
                  style={{ transform: `rotateY(${(360 / count) * i}deg) translateZ(${radius}px)` }}
                >
                  <IssueCard issue={issue} number={i + 1} onOpen={setOpenId} />
                </li>
              ))}
            </motion.ul>
            <span className="lb-more__floor" aria-hidden="true" />
            {compact && showHint ? (
              <span className="lb-more__swipe-hint" aria-hidden="true">
                <svg viewBox="0 0 48 48" fill="none">
                  <path
                    d="M39 24a15 15 0 1 1-5-11"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M32 6v8h8"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Swipe to explore
              </span>
            ) : null}
          </motion.div>
        )}
      </div>
      {open ? <ComicGallery title={open.title} photos={open.gallery} onClose={close} /> : null}
    </section>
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
