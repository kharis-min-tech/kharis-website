/**
 * The homepage hero media now lives in shared/hero-media.ts, because Content
 * Studio seeds its Hero slots from the same list and the two had drifted.
 * This re-export keeps `@/lib/hero-media` working for the app.
 */
export * from "../../../../shared/hero-media";
