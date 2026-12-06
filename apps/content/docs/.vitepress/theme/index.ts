import type { Theme } from "vitepress";
import DefaultTheme from "vitepress/theme";
import { h, onMounted } from "vue";
import Screenshot from "./components/Screenshot.vue";
import Wordmark from "./components/Wordmark.vue";
import { navHoverPill } from "./nav-pill";
import "./style.css";

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      // A slot, not a hero action: VitePress prefixes /documentation/ onto an
      // action's link, so the button would never leave the docs. It needs a
      // full page load to the studio at the site root.
      //
      // Rendering here puts it outside VitePress's scoped button styles, which
      // is why it used to arrive on the page as bare blue text. It is styled
      // as a link with an arrow in style.css instead, which also tells it
      // apart from the two buttons above it.
      // The dove, the particle wordmark and the gold line, in place of the
      // hero's own name/text. They come from one component so the docs open
      // the way the studio's sign-in screen does.
      "home-hero-info-before": () => h(Wordmark),
      "home-hero-actions-after": () =>
        h("a", { class: "studio-link", href: "/", target: "_self" }, "Open the studio \u2192"),
    });
  },
  enhanceApp({ app }) {
    app.component("Screenshot", Screenshot);
  },
  setup() {
    onMounted(navHoverPill);
  },
} satisfies Theme;
