/** Use the current KP2 app until the kharis.org/kp2 cutover. Override with NEXT_PUBLIC_KP2_URL. */
export const KP2_URL =
  process.env.NEXT_PUBLIC_KP2_URL ||
  (process.env.NODE_ENV === "development"
    ? "http://localhost:3001/kp2"
    : "https://kharis-kp2.itadmin-a94.workers.dev/kp2");

/** A KP2 branch's page on the KP2 site, which uses the same slugs ("kp2-london"). */
export const kp2BranchUrl = (slug: string) => `${KP2_URL}/branches/${slug}`;

/** The KP2 logo the KP2 site's header uses: black on a transparent square. */
export const KP2_LOGO_URL =
  "https://images.kharis.org/site-images/kp2/2d0d7fb8b146df33/kp2-logo-new.png";
