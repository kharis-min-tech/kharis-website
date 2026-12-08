import type { Metadata } from "next";
import { Suspense } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import { FloatingThemeToggle } from "@/components/FloatingThemeToggle";
import { ScrollRestoration } from "@/components/ScrollRestoration";
import { SiteChat } from "@/components/SiteChat";
import { SiteFeaturesProvider } from "@/components/SiteFeaturesProvider";
import { SiteSpotlight } from "@/components/spotlight/SiteSpotlight";
import { SmoothNavigation } from "@/components/SmoothNavigation";
import { ThemeProvider } from "@/components/ThemeProvider";
import { SiteIntro } from "@/components/SiteIntro";
import { kharisApiConfigured } from "@/lib/kharis-api";
import { fetchSiteContents } from "@/lib/site-contents";
import { SITE_INTRO_BOOTSTRAP } from "@/lib/site-intro";
import { DEFAULT_SEASONAL_FEATURES, resolveFastingSettings } from "../../../../shared/fasting";
import "./globals.css";
import "./motion.css";
import "./mobile.css";
import "./refresh-overrides.css";

/* Clean Vive / Apple-like type (not bubble Quicksand).
 * Loaded as the variable font (no `weight` key) so body copy can sit at 400
 * while headings stay at 800. The old static set started at 500, which is why
 * every paragraph on the site had to be 600 — there was nothing lighter. */
const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://kharis.org"),
  title: "Kharis Church",
  description: "Changing our world with a touch of His Grace. Find a Kharis branch near you.",
  other: {
    "color-scheme": "light",
  },
};

export const viewport = {
  colorScheme: "light" as const,
  /* Lets the page use the whole screen on a notched or rounded phone, which is
   * what the `env(safe-area-inset-*)` rules in globals.css are written
   * against - without this the browser letterboxes the page and every one of
   * them resolves to 0. Width and initial-scale keep Next's defaults. */
  viewportFit: "cover" as const,
};

/** Public pages can be a minute old. Repeat visits skip a fresh database round trip. */
export const revalidate = 60;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let fastingEnabled = !kharisApiConfigured;
  let mascotChristmasHat = DEFAULT_SEASONAL_FEATURES.mascotChristmasHat;
  try {
    const contents = await fetchSiteContents("kharis");
    fastingEnabled = resolveFastingSettings(contents.fasting, kharisApiConfigured).isEnabled;
    if (contents.seasonal) mascotChristmasHat = contents.seasonal.mascotChristmasHat;
  } catch {
    // Keep defaults when remote Content Studio API is unavailable.
  }

  return (
    <html
      lang="en"
      className={sans.variable}
      data-site-intro="pending"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SITE_INTRO_BOOTSTRAP }} />
        <noscript>
          <style>{`.site-intro{display:none!important}html[data-site-intro]{overflow:auto!important}`}</style>
        </noscript>
        <meta name="color-scheme" content="light" />
        <link rel="preconnect" href="https://cqgyiqxhpxwasogpdghx.supabase.co" />
        <link rel="preconnect" href="https://images.kharis.org" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('kharis-site-theme');var d=t==='dark'?'dark':'light';document.documentElement.dataset.theme=d;document.documentElement.style.colorScheme=d;}catch(e){document.documentElement.dataset.theme='light';document.documentElement.style.colorScheme='light';}})();`,
          }}
        />
      </head>
      <body className={`${sans.className} antialiased`}>
        <ThemeProvider>
          <SiteFeaturesProvider features={{ fastingEnabled, mascotChristmasHat }}>
            <ScrollRestoration />
            <SmoothNavigation />
            <SiteIntro />
            <div id="site-content">
              {children}
              <FloatingThemeToggle />
              <Suspense fallback={null}>
                <SiteSpotlight />
              </Suspense>
              <SiteChat />
            </div>
          </SiteFeaturesProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
