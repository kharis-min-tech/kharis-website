"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import { cdnImage } from "@/lib/image-cdn";
import type { GalleryWork } from "@/lib/life-gallery";

const PHOTO_WIDTHS = [320, 480, 640, 960];

function photograph(src: string, width: number) {
  return cdnImage(src, { width, height: width * 1.25, fit: "cover" });
}

export function TouchWalkthrough({
  works,
  onOpen,
}: {
  works: GalleryWork[];
  onOpen: (slug: string) => void;
}) {
  const [selected, setSelected] = useState(0);
  const gesture = useRef<{ id: number; x: number; y: number; time: number } | null>(null);
  const suppressClick = useRef(false);

  const count = works.length;
  const index = count ? selected % count : 0;
  const current = works[index]?.activity;
  if (!current) return null;

  function move(direction: number) {
    setSelected((value) => (value + direction + count) % count);
  }

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary) return;
    suppressClick.current = false;
    if (event.pointerType === "mouse" || count < 2) return;
    gesture.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      time: event.timeStamp,
    };
  }

  function moveSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (start?.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
    const limit = event.currentTarget.clientWidth * 0.16;
    const offset = Math.max(-limit, Math.min(limit, dx * 0.5));
    event.currentTarget.style.setProperty("--walk-drag", `${offset}px`);
  }

  function clearSwipe(stage: HTMLDivElement) {
    gesture.current = null;
    stage.style.removeProperty("--walk-drag");
  }

  function finishSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (start?.id !== event.pointerId) return;
    clearSwipe(event.currentTarget);
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    const distance = Math.abs(dx);
    const flick = distance >= 22 && distance / Math.max(1, event.timeStamp - start.time) >= 0.35;
    if (distance <= Math.abs(dy) || (distance < 45 && !flick)) return;
    suppressClick.current = true;
    move(dx < 0 ? 1 : -1);
  }

  return (
    <section
      className="life-gallery__walk"
      aria-label="Photo walkthrough"
      onKeyDown={(event) => {
        if (count < 2 || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
        event.preventDefault();
        move(event.key === "ArrowRight" ? 1 : -1);
      }}
    >
      <div
        className="life-gallery__walk-stage"
        onPointerDown={startSwipe}
        onPointerMove={moveSwipe}
        onPointerUp={finishSwipe}
        onPointerCancel={(event) => clearSwipe(event.currentTarget)}
      >
        {works.map(({ activity }, workIndex) => {
          const distance = (workIndex - index + count) % count;
          if (distance > 1 && distance < count - 1) return null;
          const position = distance > 1 ? -1 : distance;

          return (
            <div
              key={activity.slug}
              className="life-gallery__walk-frame"
              data-position={position}
              aria-hidden="true"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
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
            </div>
          );
        })}
        <button
          className="life-gallery__walk-open"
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
          onClick={() => move(-1)}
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
          onClick={() => move(1)}
        >
          <ChevronRight size={22} aria-hidden />
        </button>
      </div>
      <p className="life-gallery__walk-hint">Swipe to explore. Tap the centre photo to open it.</p>
    </section>
  );
}
