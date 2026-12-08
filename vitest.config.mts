import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Root config for the whole monorepo. Tests live next to the code they cover
// (apps/<app>/**/*.test.ts, shared/*.test.ts). Pure logic only for now —
// Node environment, no DOM.

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const common = {
  // The Next apps' tsconfigs set `jsx: "preserve"` for Next's own compiler;
  // tests importing components need Vite to compile the JSX itself.
  oxc: { jsx: { runtime: "automatic" as const } },
  test: {
    exclude: ["**/node_modules/**", "**/.next/**", "**/.open-next/**", "**/.wrangler/**"],
    environment: "node" as const,
  },
};

// Every Next app declares `@/*` in its own tsconfig, and they do not all point
// to the same place: main maps it to src/, content and kp2 map it to the app
// root. Vite has no equivalent of tsconfig paths, so each app gets its own
// project with its own alias. Without this, any module that imports through
// `@/` fails to load under test even when the test itself uses a relative path.
const app = (name: string, aliasTarget: string) => ({
  ...common,
  resolve: { alias: { "@/": `${here(aliasTarget)}/` } },
  test: {
    ...common.test,
    name,
    root: here(`apps/${name}`),
    include: ["**/*.{test,spec}.{ts,tsx}"],
  },
});

export default defineConfig({
  test: {
    projects: [
      app("main", "apps/main/src"),
      app("kp2", "apps/kp2"),
      app("content", "apps/content"),
      {
        ...common,
        test: {
          ...common.test,
          name: "shared",
          root: here("shared"),
          include: ["**/*.{test,spec}.{ts,tsx}"],
        },
      },
    ],
  },
});
