"use client";

import { animate, motion, useMotionValue, useTransform, type MotionValue } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { cdnImage } from "@/lib/image-cdn";
import type { GalleryWork } from "@/lib/life-gallery";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";

const PHOTO_WIDTHS = [320, 480, 640, 960];

function photograph(src: string, width: number) {
  return cdnImage(src, { width, height: width * 1.25, fit: "cover" });
}

const FRAME_SPACING = 0.76;
const RELEASE_LOOKAHEAD = 0.18;

function wrap(index: number, count: number) {
  return ((index % count) + count) % count;
}

function WalkFrame({
  work,
  index,
  count,
  position,
  selected,
}: {
  work: GalleryWork;
  index: number;
  count: number;
  position: MotionValue<number>;
  selected: number;
}) {
  const offset = useTransform(
    position,
    (value) => wrap(index - value + count / 2, count) - count / 2,
  );
  const transform = useTransform(offset, (value) => {
    const depth = Math.min(1.7, Math.abs(value));
    const angle = Math.max(-1, Math.min(1, value)) * -33;
    return `translate3d(${value * FRAME_SPACING * 100}%, 0, ${depth * -165}px) rotateY(${angle}deg) scale(${1 - depth * 0.16})`;
  });
  const opacity = useTransform(offset, (value) => {
    const distance = Math.abs(value);
    return Math.max(0, 1 - distance * 0.22 - Math.max(0, distance - 1) * 0.78);
  });
  const zIndex = useTransform(offset, (value) => Math.max(0, 3 - Math.round(Math.abs(value) * 2)));
  const distance = wrap(index - selected, count);
  const { activity } = work;

  return (
    <motion.div
      className="life-gallery__walk-frame"
      aria-hidden="true"
      style={{ transform, opacity, zIndex }}
    >
      {Math.min(distance, count - distance) <= 2 ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={photograph(activity.image, 640)}
          srcSet={PHOTO_WIDTHS.map(
            (width) => `${photograph(activity.image, width)} ${width}w`,
          ).join(", ")}
          sizes="(max-width: 720px) 62vw, 28rem"
          width={640}
          height={800}
          alt=""
          draggable={false}
          decoding="async"
        />
      ) : null}
    </motion.div>
  );
}

type Swipe = {
  id: number;
  x: number;
  y: number;
  lastX: number;
  lastTime: number;
  velocity: number;
  step: number;
  origin: number | null;
};

export function TouchWalkthrough({
  works,
  onOpen,
}: {
  works: GalleryWork[];
  onOpen: (slug: string) => void;
}) {
  const [selected, setSelected] = useState(0);
  const position = useMotionValue(0);
  const animation = useRef<ReturnType<typeof animate> | null>(null);
  const photo = useRef<HTMLButtonElement>(null);
  const gesture = useRef<Swipe | null>(null);
  const suppressClick = useRef(false);
  const reduced = usePrefersReducedMotion();

  useEffect(() => () => animation.current?.stop(), []);

  const count = works.length;
  const index = count ? wrap(selected, count) : 0;
  const current = works[index]?.activity;
  if (!current) return null;

  function settle(destination: number, velocity = 0) {
    animation.current?.stop();
    setSelected(destination);
    if (reduced) {
      position.set(destination);
      return;
    }
    animation.current = animate(position, destination, {
      type: "spring",
      stiffness: 280,
      damping: 32,
      velocity,
      restDelta: 0.002,
      restSpeed: 0.01,
    });
  }

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary) return;
    suppressClick.current = false;
    if (event.pointerType === "mouse" || count < 2 || !photo.current) return;
    gesture.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
      step: photo.current.offsetWidth * FRAME_SPACING,
      origin: null,
    };
  }

  function moveSwipe(event: PointerEvent<HTMLDivElement>) {
    const swipe = gesture.current;
    if (!swipe || swipe.id !== event.pointerId || !swipe.step) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    if (swipe.origin === null) {
      if (Math.abs(dx) < 5 || Math.abs(dx) <= Math.abs(dy)) return;
      animation.current?.stop();
      swipe.origin = position.get();
      suppressClick.current = true;
    }

    swipe.velocity =
      (((swipe.lastX - event.clientX) / swipe.step) * 1000) /
      Math.max(8, event.timeStamp - swipe.lastTime);
    swipe.lastX = event.clientX;
    swipe.lastTime = event.timeStamp;
    const drag = -dx / swipe.step;
    const distance = Math.abs(drag);
    const travel = distance <= 1 ? distance : 1 + (distance - 1) * 0.18;
    if (!reduced) position.set(swipe.origin + Math.sign(drag) * travel);
  }

  function finishSwipe(event: PointerEvent<HTMLDivElement>) {
    const swipe = gesture.current;
    if (!swipe || swipe.id !== event.pointerId) return;
    gesture.current = null;
    if (swipe.origin === null) return;

    const anchor = Math.round(swipe.origin);
    const drag = (swipe.x - event.clientX) / swipe.step;
    const velocity =
      event.timeStamp - swipe.lastTime < 85 ? Math.max(-6, Math.min(6, swipe.velocity)) : 0;
    const release = swipe.origin + drag + velocity * RELEASE_LOOKAHEAD;
    const destination = Math.max(anchor - 1, Math.min(anchor + 1, Math.round(release)));
    settle(destination, velocity);
  }

  function cancelSwipe(event: PointerEvent<HTMLDivElement>) {
    const swipe = gesture.current;
    if (!swipe || swipe.id !== event.pointerId) return;
    gesture.current = null;
    if (swipe.origin !== null) settle(selected);
  }

  return (
    <section
      className="life-gallery__walk"
      aria-label="Photo walkthrough"
      onKeyDown={(event) => {
        if (count < 2 || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
        event.preventDefault();
        settle(selected + (event.key === "ArrowRight" ? 1 : -1));
      }}
    >
      <div
        className="life-gallery__walk-stage"
        onPointerDown={startSwipe}
        onPointerMove={moveSwipe}
        onPointerUp={finishSwipe}
        onPointerCancel={cancelSwipe}
      >
        {works.map((work, workIndex) => (
          <WalkFrame
            key={work.activity.slug}
            work={work}
            index={workIndex}
            count={count}
            position={position}
            selected={selected}
          />
        ))}
        <button
          className="life-gallery__walk-open"
          ref={photo}
          type="button"
          aria-haspopup="dialog"
          aria-label={`Open ${current.title}`}
          onClick={(event) => {
            if (suppressClick.current && event.detail !== 0) return;
            event.currentTarget.focus({ preventScroll: true });
            onOpen(current.slug);
          }}
        />
      </div>
      <div className="life-gallery__walk-controls">
        <button
          type="button"
          aria-label="Previous photograph"
          disabled={count < 2}
          onClick={() => settle(selected - 1)}
        >
          <ChevronLeft size={22} aria-hidden />
        </button>
        <div className="life-gallery__walk-caption" aria-live="polite">
          <strong>{current.title}</strong>
          <span>
            {index + 1} of {count}
          </span>
        </div>
        <button
          type="button"
          aria-label="Next photograph"
          disabled={count < 2}
          onClick={() => settle(selected + 1)}
        >
          <ChevronRight size={22} aria-hidden />
        </button>
      </div>
      <p className="life-gallery__walk-hint">Swipe to explore. Tap the centre photo to open it.</p>
    </section>
  );
}
