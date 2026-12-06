"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * "Content Studio" drawn as particles.
 *
 * The words are painted once into an offscreen canvas and every lit pixel
 * becomes a dot. Each dot flies in from a scatter, drifts, is pushed aside by
 * the pointer and springs back to its letterform. The real text sits behind
 * the canvas for screen readers, and with reduced motion the dots are simply
 * placed at home and left alone.
 *
 * Deliberately slow: the springs are soft and heavily damped so it settles
 * over a couple of seconds rather than snapping into place.
 *
 * The tones are read on every frame rather than captured when the dots are
 * built, so switching theme recolours them mid-flight instead of restarting
 * the entrance.
 */

/**
 * On ink, the design system's purple and yellow, "Content" cool and "Studio"
 * warm. On white the wordmark is purple throughout: the yellow's text tone is
 * the only yellow readable there, and drawn as scattered dots rather than
 * solid type it comes out olive. The gold stays, on the line underneath.
 */
function tones() {
  const dark =
    typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  return dark ? { cool: "#a97ae7", warm: "#f7be1d" } : { cool: "#630ed4", warm: "#630ed4" };
}

export function Wordmark({ className }: { className?: string }) {
  const hostRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef<number | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  const start = useCallback(() => {
    const el = hostRef.current;
    if (!el) return;

    const width = el.clientWidth;
    const height = el.clientHeight;
    // Laid out late (fonts, flex) - try again next frame rather than
    // measuring zero and drawing nothing.
    if (!width || !height) {
      frameRef.current = requestAnimationFrame(start);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.width = width * dpr;
    el.height = height * dpr;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const buffer = document.createElement("canvas");
    buffer.width = width;
    buffer.height = height;
    const paintCtx = buffer.getContext("2d");
    if (!paintCtx) return;

    const font = (size: number) =>
      `800 ${size}px "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif`;
    const WORDS = "Content Studio";

    // Grow the wordmark until it nearly fills the width it was given.
    paintCtx.font = font(20);
    const measured = paintCtx.measureText(WORDS).width || 1;
    const size = Math.min(210, Math.floor((20 * (width * 0.94)) / measured));
    paintCtx.font = font(size);

    const full = paintCtx.measureText(WORDS).width;
    const head = paintCtx.measureText("Content ").width;
    const left = (width - full) / 2;
    const top = (height - size * 1.02) / 2;
    paintCtx.fillStyle = "#fff";
    paintCtx.textBaseline = "top";
    paintCtx.fillText(WORDS, left, top);

    const pixels = paintCtx.getImageData(0, 0, width, height).data;
    // Sampling stride: smaller means more dots, closer together.
    const step = width > 900 ? 2 : 3;
    const dots: {
      hx: number;
      hy: number;
      x: number;
      y: number;
      vx: number;
      vy: number;
      phase: number;
      warm: boolean;
    }[] = [];

    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        if (pixels[(y * width + x) * 4 + 3]! <= 130) continue;
        // Each dot starts a little away from where it belongs and fades up
        // into place. It used to be flung in from beyond the edges of the
        // canvas, which made loading the screen the loudest thing on it.
        const angle = Math.random() * Math.PI * 2;
        const drift = 10 + Math.random() * 26;
        dots.push({
          hx: x,
          hy: y,
          x: x + Math.cos(angle) * drift,
          y: y + Math.sin(angle) * drift,
          vx: 0,
          vy: 0,
          phase: Math.random() * Math.PI * 2,
          // "Studio" picks up the yellow, "Content" the light purple.
          warm: x > left + head - step,
        });
      }
    }

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) {
      for (const dot of dots) {
        dot.x = dot.hx;
        dot.y = dot.hy;
      }
    }

    const pointer = { x: -9999, y: -9999 };
    const onMove = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
    };
    const onLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);

    // The words fade up over this long, measured in real time so a slow
    // machine gets the same entrance rather than a quicker one.
    const FADE_MS = 2200;
    const began = performance.now();

    let clock = 0;
    const paint = (at: number) => {
      clock += 0.007;

      const through = still ? 1 : Math.min(1, (at - began) / FADE_MS);
      // Smoothstep: no sudden start, no sudden stop.
      ctx.globalAlpha = through * through * (3 - 2 * through);

      ctx.clearRect(0, 0, width, height);
      const { cool, warm } = tones();
      for (const dot of dots) {
        if (!still) {
          const dx = dot.x - pointer.x;
          const dy = dot.y - pointer.y;
          const distance = dx * dx + dy * dy;
          if (distance < 13000 && distance > 0.01) {
            const push = ((13000 - distance) / 13000) * 1.9;
            const length = Math.sqrt(distance);
            dot.vx += (dx / length) * push;
            dot.vy += (dy / length) * push;
          }
          // Breathe, so it is never completely still.
          const hx = dot.hx + Math.sin(clock * 0.8 + dot.phase) * 1.1;
          const hy = dot.hy + Math.cos(clock * 0.65 + dot.phase) * 1.1;
          dot.vx = (dot.vx + (hx - dot.x) * 0.021) * 0.93;
          dot.vy = (dot.vy + (hy - dot.y) * 0.021) * 0.93;
          dot.x += dot.vx;
          dot.y += dot.vy;
        }
        ctx.fillStyle = dot.warm ? warm : cool;
        ctx.fillRect(dot.x, dot.y, 1.9, 1.9);
      }
      frameRef.current = requestAnimationFrame(paint);
    };
    frameRef.current = requestAnimationFrame(paint);

    cleanupRef.current = () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  useEffect(() => {
    start();

    // The letterforms are rasterised at one width, so a resize has to redraw
    // them - otherwise the bitmap is simply stretched and the words blur.
    // Debounced, because a drag fires this continuously.
    const host = hostRef.current;
    let settle: ReturnType<typeof setTimeout> | null = null;
    const observer =
      host && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (settle) clearTimeout(settle);
            settle = setTimeout(() => {
              if (frameRef.current) cancelAnimationFrame(frameRef.current);
              cleanupRef.current?.();
              start();
            }, 180);
          })
        : null;
    observer?.observe(host!);

    return () => {
      if (settle) clearTimeout(settle);
      observer?.disconnect();
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      cleanupRef.current?.();
    };
  }, [start]);

  return (
    <div className={className}>
      <h1 className="sr-only">Content Studio</h1>
      <canvas
        ref={hostRef}
        aria-hidden
        className="block h-full w-full"
        style={{ cursor: "crosshair" }}
      />
    </div>
  );
}
