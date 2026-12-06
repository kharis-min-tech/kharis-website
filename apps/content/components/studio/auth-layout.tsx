"use client";

import Link from "next/link";
import { Mark } from "@/components/studio/mark";
import { ThemeToggle } from "@/components/studio/theme-toggle";
import { Wordmark } from "@/components/studio/wordmark";
import { cn } from "@/lib/utils";

/**
 * One centred column on ink, under a particle "Content Studio".
 *
 * This replaced a split screen: a dark verse panel on the left, a form card on
 * the right, and five animated layers behind both. The wordmark is the whole
 * identity now, so the form needs no card of its own - just fields on the
 * background, which is also one less border to look at.
 *
 * It follows the theme like every other screen. It used to be pinned dark on
 * the grounds that the particles only read on ink - true of the yellow and the
 * light purple, so on white the dots take the brand purple and the yellow's
 * text tone instead. Pinning it meant the docs showed a dark picture on a light
 * page, and someone who had chosen light mode was thrown into the dark every
 * time they signed in.
 */
export function AuthLayout({
  title,
  description,
  children,
  footer,
  center = false,
  showTitle = true,
}: {
  title: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  center?: boolean;
  /** Off for sign-in, where the fields speak for themselves. */
  showTitle?: boolean;
}) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-14 text-foreground sm:px-8">
      {/* One soft glow, not a wash of gradients. Fainter on white, where the
          same strength reads as a stain rather than a light. */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[14%] h-[28rem] w-[56rem] -translate-x-1/2 opacity-50 dark:opacity-100"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(99,14,212,0.18), rgba(99,14,212,0) 70%)",
        }}
      />

      <ThemeToggle variant="pill" className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6" />

      <div className="relative z-10 flex w-full max-w-[72rem] flex-col items-center">
        {/* The real dove, same one the sidebar and the main site's nav use.
            auto: ink on white, white on ink. */}
        <Mark tone="auto" className="mb-6 h-14 w-14" />

        <Wordmark className="h-[9rem] w-full sm:h-[12rem] lg:h-[14.5rem]" />

        <p className="studio-eyebrow mt-1">Kharis Church</p>

        <div className="mt-10 w-full max-w-[23.25rem]">
          {showTitle ? (
            <div className="mb-5 text-center">
              <h2 className="font-heading text-xl font-extrabold">{title}</h2>
              {description ? (
                <div className="mt-1.5 text-sm text-muted-foreground">{description}</div>
              ) : null}
            </div>
          ) : null}
          {children ? <div className={cn(center && "text-center")}>{children}</div> : null}
          {footer ? (
            <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>
          ) : null}
        </div>
      </div>

      <p className="absolute bottom-5 z-10 flex gap-4 text-xs text-muted-foreground">
        <a href="/documentation" className="hover:text-foreground hover:underline">
          Help
        </a>
        <Link href="/cookies" className="hover:text-foreground hover:underline">
          Cookie policy
        </Link>
      </p>
    </div>
  );
}
