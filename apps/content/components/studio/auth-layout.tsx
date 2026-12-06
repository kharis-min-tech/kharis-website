"use client";

import Link from "next/link";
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
 * Always dark, whatever the theme. Signing in is not a place you need a light
 * mode, and the particles only read on ink.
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
    <div className="dark relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-14 text-foreground sm:px-8">
      {/* One soft glow, not a wash of gradients. */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[14%] h-[28rem] w-[56rem] -translate-x-1/2"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(99,14,212,0.18), rgba(12,12,14,0) 70%)",
        }}
      />

      <div className="relative z-10 flex w-full max-w-[72rem] flex-col items-center">
        <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-xl bg-[#630ed4]">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
            className="h-6 w-6"
          >
            <path d="M3 13c4-7 10-9 18-9-2 9-8 14-14 15l-2 3" />
            <path d="M5 19c2-3 5-5 9-6" />
          </svg>
        </div>

        <Wordmark className="h-[9rem] w-full sm:h-[12rem] lg:h-[14.5rem]" />

        <p className="studio-eyebrow mt-1 text-[#f7be1d]">Kharis Church</p>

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
