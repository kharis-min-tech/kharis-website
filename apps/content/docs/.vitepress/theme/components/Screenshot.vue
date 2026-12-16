<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import { withBase } from "vitepress";
import published from "../../screenshot-urls.json";

/**
 * A screenshot in light and dark, either of which can be opened full size.
 *
 * The pictures are 1440x900 at 1.5x, so in the body of a page they are drawn
 * at about a third of their real width and the small print in them is not
 * readable. Clicking one opens it over the page at its own size.
 */
const props = defineProps<{ name: string; alt: string }>();

const urls: Record<string, string> = published;

function source(file: string) {
  return urls[`/screenshots/${file}`] ?? withBase(`/screenshots/${file}`);
}

const light = computed(() => source(`${props.name}.png`));
const dark = computed(() => source(`${props.name}-dark.png`));

/* The captures are 2160px masters on R2. In the body of a page one is drawn
   in the documentation column, around 640px wide, so the master is roughly
   ten times the bytes the inline view can use.
 *
 * Transforms are enabled on the images.kharis.org zone, so the inline view
 * asks for the width it actually draws and `format=auto` hands back AVIF or
 * WebP by Accept header: `overview.png` is 203KB as the master and 71KB as a
 * 1200px AVIF. The lightbox deliberately keeps asking for the master, because
 * that is the view the small print exists for and where a lossy pass over
 * text would show.
 *
 * Any URL not on that host comes back untouched - a local /screenshots/ path
 * in development, before `npm run screenshots:upload` has published the
 * captures - because a /cdn-cgi/image/ prefix on any other host is a 404. */
const TRANSFORM_HOST = "https://images.kharis.org/";

function resized(url: string, width: number) {
  if (!url.startsWith(TRANSFORM_HOST)) return url;
  const path = url.slice(TRANSFORM_HOST.length);
  return `${TRANSFORM_HOST}cdn-cgi/image/width=${width},format=auto/${path}`;
}

/* 480 covers a phone at 1x, 720 the documentation column at 1x, and 1200 both
   of those on a 2x screen. Nothing larger: the master is a click away. */
const inlineWidths = [480, 720, 1200];

function srcset(url: string) {
  if (!url.startsWith(TRANSFORM_HOST)) return undefined;
  return inlineWidths.map((width) => `${resized(url, width)} ${width}w`).join(", ");
}

/* The window is `margin: 2rem auto` inside the documentation column, so it is
   that column's width above 960px and the viewport less its padding below. */
const inlineSizes = "(min-width: 960px) 640px, calc(100vw - 3rem)";

const open = ref<{ src: string; alt: string } | null>(null);
let opener: HTMLElement | null = null;

/* The close button is the dialog's only focusable control, so it is both
   where focus goes on open and where Tab has to stay. */
const closeButton = ref<HTMLElement | null>(null);

/* VitePress mounts the whole site into #app, and the overlay is teleported to
   body, so it sits outside #app rather than within it. Marking #app inert
   while the overlay is up is what makes aria-modal true: the page behind
   stops taking focus and stops being read, instead of only looking covered. */
function appRoot() {
  return typeof document === "undefined" ? null : document.getElementById("app");
}

function show(event: MouseEvent, src: string, alt: string) {
  opener = event.currentTarget as HTMLElement;
  open.value = { src, alt };
}

/* Both sides of the overlay are driven from the watcher below, the focus
   return included: calling opener.focus() from here would run while #app is
   still inert, which silently does nothing and drops focus onto <body>. */
function close() {
  open.value = null;
}

function onKey(event: KeyboardEvent) {
  if (event.key === "Escape") {
    close();
    return;
  }
  /* With one control inside and an inert page behind, Tab would otherwise
     leave for the browser chrome. Hold it on the button. */
  if (event.key === "Tab") {
    event.preventDefault();
    closeButton.value?.focus();
  }
}

// The page behind must not scroll while the overlay is up, Escape has to work
// wherever the focus happens to be, and focus has to be inside the dialog in
// the first place: opening it used to leave focus on the thumbnail button
// behind the overlay, so Tab walked the covered page and never arrived at
// Close.
watch(open, async (value) => {
  if (typeof document === "undefined") return;
  document.body.style.overflow = value ? "hidden" : "";
  if (value) {
    appRoot()?.setAttribute("inert", "");
    document.addEventListener("keydown", onKey);
    await nextTick();
    closeButton.value?.focus();
  } else {
    /* Lift inert first. The thumbnail lives inside #app, so it cannot take
       focus until it does. */
    appRoot()?.removeAttribute("inert");
    document.removeEventListener("keydown", onKey);
    opener?.focus();
    opener = null;
  }
});

onBeforeUnmount(() => {
  if (typeof document === "undefined") return;
  document.body.style.overflow = "";
  appRoot()?.removeAttribute("inert");
  document.removeEventListener("keydown", onKey);
});
</script>

<template>
  <div class="screenshot-window screenshot-light">
    <button type="button" class="screenshot-open" @click="show($event, light, alt)">
      <img
        :src="resized(light, 1200)"
        :srcset="srcset(light)"
        :sizes="inlineSizes"
        :alt="alt"
        loading="lazy"
        decoding="async"
      />
      <span class="screenshot-hint" aria-hidden="true">Click to enlarge</span>
    </button>
  </div>
  <div class="screenshot-window screenshot-dark">
    <button
      type="button"
      class="screenshot-open"
      @click="show($event, dark, `${alt}, in dark mode`)"
    >
      <img
        :src="resized(dark, 1200)"
        :srcset="srcset(dark)"
        :sizes="inlineSizes"
        :alt="`${alt}, in dark mode`"
        loading="lazy"
        decoding="async"
      />
      <span class="screenshot-hint" aria-hidden="true">Click to enlarge</span>
    </button>
  </div>

  <Teleport to="body">
    <div
      v-if="open"
      class="screenshot-lightbox"
      role="dialog"
      aria-modal="true"
      :aria-label="open.alt"
      @click="close"
    >
      <button
        ref="closeButton"
        type="button"
        class="screenshot-close"
        aria-label="Close"
        @click="close"
      >
        &times;
      </button>
      <img :src="open.src" :alt="open.alt" @click.stop />
    </div>
  </Teleport>
</template>
