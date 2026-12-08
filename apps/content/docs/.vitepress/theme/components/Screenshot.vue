<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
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

const open = ref<{ src: string; alt: string } | null>(null);
let opener: HTMLElement | null = null;

function show(event: MouseEvent, src: string, alt: string) {
  opener = event.currentTarget as HTMLElement;
  open.value = { src, alt };
}

function close() {
  open.value = null;
  opener?.focus();
  opener = null;
}

function onKey(event: KeyboardEvent) {
  if (event.key === "Escape") close();
}

// The page behind must not scroll while the overlay is up, and Escape has to
// work wherever the focus happens to be.
watch(open, (value) => {
  if (typeof document === "undefined") return;
  document.body.style.overflow = value ? "hidden" : "";
  if (value) document.addEventListener("keydown", onKey);
  else document.removeEventListener("keydown", onKey);
});

onBeforeUnmount(() => {
  if (typeof document === "undefined") return;
  document.body.style.overflow = "";
  document.removeEventListener("keydown", onKey);
});
</script>

<template>
  <div class="screenshot-window screenshot-light">
    <button type="button" class="screenshot-open" @click="show($event, light, alt)">
      <img :src="light" :alt="alt" loading="lazy" decoding="async" />
      <span class="screenshot-hint" aria-hidden="true">Click to enlarge</span>
    </button>
  </div>
  <div class="screenshot-window screenshot-dark">
    <button
      type="button"
      class="screenshot-open"
      @click="show($event, dark, `${alt}, in dark mode`)"
    >
      <img :src="dark" :alt="`${alt}, in dark mode`" loading="lazy" decoding="async" />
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
      <button type="button" class="screenshot-close" aria-label="Close" @click="close">
        &times;
      </button>
      <img :src="open.src" :alt="open.alt" @click.stop />
    </div>
  </Teleport>
</template>
