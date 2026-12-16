import type { Metadata } from "next";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { LifeShell } from "@/components/LifeShell";

const TITLE = "Kharis Life | Kharis Church";
const DESCRIPTION =
  "The Christian life is not designed to be lived in isolation. Baptism, fasting, children’s ministry, and serving in departments at Kharis.";

/* This page is the one people share: it is a room of the church's own
   photographs, and a link to it with no card is a grey rectangle. The share
   image is a real Kharis photograph rather than a logo card, for the same
   reason the page itself is. */
export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/life" },
  openGraph: {
    type: "website",
    url: "https://kharis.org/life",
    siteName: "Kharis Church",
    title: TITLE,
    description: DESCRIPTION,
    images: [
      {
        url: "https://images.kharis.org/cdn-cgi/image/width=1200,height=630,quality=80,fit=cover,format=auto/site-images/main/13c9297f7be9a14a/baptism-water.jpg",
        width: 1200,
        height: 630,
        alt: "A baptism at Kharis Church",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [
      "https://images.kharis.org/cdn-cgi/image/width=1200,height=630,quality=80,fit=cover,format=auto/site-images/main/13c9297f7be9a14a/baptism-water.jpg",
    ],
  },
};

export default function LifeLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="bg-bg text-fg">
      <SiteHeader />
      <LifeShell>{children}</LifeShell>
      <SiteFooter />
    </main>
  );
}
