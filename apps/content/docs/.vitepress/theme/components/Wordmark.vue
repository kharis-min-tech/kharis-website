<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { useData } from "vitepress";

/**
 * "Content Studio" drawn as particles — the same entrance as the studio's own
 * sign-in screen, ported from components/studio/wordmark.tsx.
 *
 * The words are painted once into an offscreen canvas and every lit pixel
 * becomes a dot. Each dot flies in from a small scatter, drifts, is pushed
 * aside by the pointer and springs back to its letterform. The real text sits
 * behind the canvas for screen readers, and with reduced motion the dots are
 * placed at home and left alone.
 *
 * Two things differ from the studio's copy, both because the docs have a light
 * mode the sign-in screen doesn't: the tones are read per frame so switching
 * theme recolours the dots without restarting the animation, and on white the
 * purple and yellow drop to the darker tones that stay readable there.
 */
const DOVE = "https://images.kharis.org/site-images/main/113a6a24b1d3741b/kharis-logo.png";
const WORDS = "Content Studio";
/** The words fade up over this long, in real time, so a slow machine gets the
    same entrance rather than a quicker one. */
const FADE_MS = 2200;

const { isDark } = useData();
const host = ref<HTMLCanvasElement | null>(null);

let frame: number | null = null;
let detach: (() => void) | null = null;
let settle: ReturnType<typeof setTimeout> | null = null;
let observer: ResizeObserver | null = null;

function tones() {
  return isDark.value ? { cool: "#a97ae7", warm: "#f7be1d" } : { cool: "#630ed4", warm: "#630ed4" };
}

function start() {
  const el = host.value;
  if (!el) return;

  const width = el.clientWidth;
  const height = el.clientHeight;
  // Laid out late (fonts, flex) — try again next frame rather than measuring
  // zero and drawing nothing.
  if (!width || !height) {
    frame = requestAnimationFrame(start);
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
  const paint = buffer.getContext("2d");
  if (!paint) return;

  const font = (size: number) =>
    `800 ${size}px "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif`;

  // Grow the wordmark until it nearly fills the width it was given.
  paint.font = font(20);
  const measured = paint.measureText(WORDS).width || 1;
  const size = Math.min(170, Math.floor((20 * (width * 0.94)) / measured));
  paint.font = font(size);

  const full = paint.measureText(WORDS).width;
  const head = paint.measureText("Content ").width;
  const left = (width - full) / 2;
  const top = (height - size * 1.02) / 2;
  paint.fillStyle = "#fff";
  paint.textBaseline = "top";
  paint.fillText(WORDS, left, top);

  const pixels = paint.getImageData(0, 0, width, height).data;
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
      // Each dot starts a little away from where it belongs and fades up into
      // place, rather than being flung in from beyond the edges.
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
        // "Studio" picks up the yellow, "Content" the purple.
        warm: x > left + head - step,
      });
    }
  }

  const stay = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (stay) {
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

  const began = performance.now();
  let clock = 0;

  const draw = (at: number) => {
    clock += 0.007;
    const { cool, warm } = tones();

    const through = stay ? 1 : Math.min(1, (at - began) / FADE_MS);
    // Smoothstep: no sudden start, no sudden stop.
    ctx.globalAlpha = through * through * (3 - 2 * through);

    ctx.clearRect(0, 0, width, height);
    for (const dot of dots) {
      if (!stay) {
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
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);

  detach = () => {
    el.removeEventListener("pointermove", onMove);
    el.removeEventListener("pointerleave", onLeave);
  };
}

function stop() {
  if (settle) clearTimeout(settle);
  if (frame) cancelAnimationFrame(frame);
  frame = null;
  detach?.();
  detach = null;
}

onMounted(() => {
  // The letterforms are measured in Plus Jakarta Sans, so wait for it. Without
  // this the first paint sizes the words in the fallback face and the wordmark
  // lands at the wrong width.
  const ready = document.fonts?.ready ?? Promise.resolve();
  ready.then(start).catch(start);

  // The letterforms are rasterised at one width, so a resize has to redraw
  // them — otherwise the bitmap is simply stretched and the words blur.
  // Debounced, because a drag fires this continuously.
  if (host.value && typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(() => {
      if (settle) clearTimeout(settle);
      settle = setTimeout(() => {
        stop();
        start();
      }, 180);
    });
    observer.observe(host.value);
  }
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
  stop();
});
</script>

<template>
  <div class="studio-wordmark">
    <img class="studio-dove" :src="DOVE" alt="" width="68" height="68" />
    <h1 class="studio-wordmark-text">Content Studio</h1>
    <canvas ref="host" aria-hidden="true" class="studio-wordmark-canvas" />
    <p class="studio-overline">Kharis Church</p>
  </div>
</template>
