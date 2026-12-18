"use client";

import { ArrowLeft, ArrowRight, BookOpen, Download } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSiteFeatures } from "@/components/SiteFeaturesProvider";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { cdnImage } from "@/lib/image-cdn";
import {
  DEFAULT_FASTING_SETTINGS,
  FASTING_GUIDE,
  FASTING_SCHEDULE,
  fastingToolbarLabel,
  resolveFastingCoverMediaType,
  type FastingSettings,
} from "../../../../../shared/fasting";
import { FastingBookletViewer } from "../../../../../shared/fasting/FastingBookletViewer";

interface FastingExperienceProps {
  page: "schedule" | "booklet" | "guide";
  schedule?: FastingSettings;
}

function devLocalMediaFallback(url: string): string | null {
  if (
    process.env.NODE_ENV === "development" &&
    url.startsWith("https://images.kharis.org/site-media/")
  ) {
    return `http://localhost:3002/api/media/${url.slice("https://images.kharis.org/".length)}`;
  }
  return null;
}

function ScheduleContent({ schedule }: { schedule: FastingSettings }) {
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null);
  const [useDevLocalCover, setUseDevLocalCover] = useState(false);
  const pdfUrl = schedule.pdfUrl.trim();
  const hasBooklet = Boolean(pdfUrl);
  const rawCoverUrl = schedule.coverImageUrl.trim();
  const devFallbackUrl = devLocalMediaFallback(rawCoverUrl);
  const resolvedCoverUrl = useDevLocalCover && devFallbackUrl ? devFallbackUrl : rawCoverUrl;
  const showCoverMedia = Boolean(resolvedCoverUrl) && failedCoverUrl !== rawCoverUrl;
  const isCoverVideo = showCoverMedia && resolveFastingCoverMediaType(schedule) === "video";
  const dateBadge = schedule.dateBadge.trim() || FASTING_SCHEDULE.badge;
  const title = schedule.title.trim() || FASTING_SCHEDULE.title;

  useEffect(() => {
    setUseDevLocalCover(false);
  }, [rawCoverUrl]);

  const handleCoverError = () => {
    if (!useDevLocalCover && devFallbackUrl) {
      setUseDevLocalCover(true);
      return;
    }
    setFailedCoverUrl(rawCoverUrl);
  };

  const coverBox = showCoverMedia ? (
    <div className="mx-auto max-w-lg overflow-hidden rounded-none border border-[var(--line-strong)] bg-[var(--surface-1)]">
      {isCoverVideo ? (
        <video
          src={resolvedCoverUrl}
          controls
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={schedule.coverImageAlt || title}
          onError={handleCoverError}
          className="block h-auto w-full bg-black object-contain"
        />
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- uses cdnImage per AGENTS.md */}
          <img
            src={cdnImage(resolvedCoverUrl, { width: 1200, quality: 86 })}
            alt={schedule.coverImageAlt || title}
            onError={handleCoverError}
            className="block h-auto w-full object-contain"
          />
        </>
      )}
    </div>
  ) : (
    <div
      className="mx-auto max-w-md rounded-none border border-white/15 p-8 text-center md:p-12"
      style={{
        background: "linear-gradient(155deg, #630ed4 0%, #3d0787 52%, #270659 100%)",
      }}
    >
      <div className="mx-auto mb-6 h-px w-12 bg-[#ffde59]" aria-hidden />
      <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#ffde59]">
        {FASTING_SCHEDULE.coverBrandKharis}
      </p>
      <h2 className="mt-4 text-3xl font-extrabold tracking-tight !text-white md:text-4xl">
        {title}
      </h2>
      <p className="mt-4 inline-block rounded-none border border-white/25 bg-black/20 px-4 py-1.5 text-sm font-semibold text-white">
        {dateBadge}
      </p>
      <div className="mx-auto mt-8 h-px w-12 bg-white/30" aria-hidden />
    </div>
  );

  return (
    <>
      <section
        className="relative overflow-hidden border-b border-white/10 bg-[#0c0814] pt-32 pb-16 md:pt-40 md:pb-20"
        style={{
          backgroundImage:
            "radial-gradient(60% 90% at 50% 0%, rgba(99, 14, 212, 0.34) 0%, rgba(12, 8, 20, 0) 72%)",
        }}
      >
        <div className="mx-auto max-w-4xl px-5 text-center md:px-8">
          <div className="inline-block rounded-none bg-[#ffde59] px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0c0814]">
            {dateBadge}
          </div>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight !text-white sm:text-5xl md:text-6xl">
            {title}
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-14 md:px-8 md:py-20">
        <div className="rounded-none border border-[var(--line-strong)] bg-[var(--surface-raised)] shadow-[var(--shadow)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] bg-[var(--surface-1)] px-5 py-3.5 md:px-7">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
              {fastingToolbarLabel(dateBadge)}
            </span>
            <span className="inline-block h-2 w-2 rounded-none bg-[#630ed4]" aria-hidden />
          </div>

          <div className="p-6 md:p-10">
            {hasBooklet && !isCoverVideo ? (
              <Link
                href="/fasting/booklet"
                aria-label={`${FASTING_SCHEDULE.viewBookletLabel} — ${title}`}
                className="block no-underline transition hover:opacity-95"
              >
                {coverBox}
              </Link>
            ) : (
              coverBox
            )}

            <div className="mt-8 flex flex-col items-stretch justify-center gap-3.5 sm:flex-row sm:items-center">
              {hasBooklet ? (
                <Link
                  href="/fasting/booklet"
                  className="inline-flex items-center justify-center gap-2 rounded-none bg-[#ffde59] px-7 py-3.5 text-sm font-extrabold text-[#0c0814] no-underline transition hover:bg-[#ffe785]"
                >
                  <BookOpen className="h-4 w-4" aria-hidden />
                  <span>{FASTING_SCHEDULE.viewBookletLabel}</span>
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  title="Fasting booklet PDF will be linked from Content Studio when published"
                  className="inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-none bg-[#ffde59]/85 px-7 py-3.5 text-sm font-extrabold text-[#0c0814]"
                >
                  <BookOpen className="h-4 w-4" aria-hidden />
                  <span>{FASTING_SCHEDULE.viewBookletLabel}</span>
                </button>
              )}

              <Link
                href="/fasting/guide"
                className="inline-flex items-center justify-center gap-2 rounded-none border border-[var(--line-strong)] bg-transparent px-7 py-3.5 text-sm font-bold text-[var(--fg)] no-underline transition hover:border-[var(--purple)] hover:bg-[var(--surface-1)] hover:text-[var(--purple)]"
              >
                <BookOpen className="h-4 w-4" aria-hidden />
                <span>{FASTING_SCHEDULE.guideCtaLabel}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function BookletContent({ schedule }: { schedule: FastingSettings }) {
  const hasBooklet = Boolean(schedule.pdfUrl.trim());
  const dateBadge = schedule.dateBadge.trim() || FASTING_SCHEDULE.badge;
  const title = schedule.title.trim() || FASTING_SCHEDULE.title;
  const downloadLabel = schedule.downloadLabel.trim() || FASTING_SCHEDULE.downloadLabel;

  return (
    <>
      <section
        className="relative overflow-hidden border-b border-white/10 bg-[#0c0814] pt-28 pb-10 md:pt-36 md:pb-12"
        style={{
          backgroundImage:
            "radial-gradient(60% 90% at 50% 0%, rgba(99, 14, 212, 0.34) 0%, rgba(12, 8, 20, 0) 72%)",
        }}
      >
        <div className="mx-auto max-w-5xl px-5 text-center md:px-8">
          <Link
            href="/fasting/schedule"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-white/75 no-underline transition hover:text-[#ffde59]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            <span>Back to Fasting Schedule</span>
          </Link>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight !text-white sm:text-4xl md:text-5xl">
            {title}
          </h1>
          <p className="mt-2 text-sm font-bold tracking-[0.06em] text-[#ffde59] md:text-base">
            {dateBadge}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-12">
        {hasBooklet ? (
          <FastingBookletViewer
            pdfUrl="/api/fasting-booklet?inline=1"
            title={title}
            variant="kharis"
          />
        ) : (
          <div className="border border-[var(--line-strong)] bg-[var(--surface-raised)] p-10 text-center">
            <p className="text-base font-bold text-[var(--fg)]">
              The fasting booklet PDF has not been published yet.
            </p>
            <p className="mt-2 text-sm text-[var(--fg-soft)]">
              Please check back soon or view the six-step Fasting Guide in the meantime.
            </p>
          </div>
        )}

        <div className="mt-8 flex flex-col items-stretch justify-center gap-3.5 sm:flex-row sm:items-center">
          {hasBooklet ? (
            <a
              href="/api/fasting-booklet"
              download
              className="inline-flex items-center justify-center gap-2 rounded-none bg-[#ffde59] px-7 py-3.5 text-sm font-extrabold text-[#0c0814] no-underline transition hover:bg-[#ffe785]"
            >
              <Download className="h-4 w-4" aria-hidden />
              <span>{downloadLabel}</span>
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-none bg-[#ffde59]/85 px-7 py-3.5 text-sm font-extrabold text-[#0c0814]"
            >
              <Download className="h-4 w-4" aria-hidden />
              <span>{downloadLabel}</span>
            </button>
          )}

          <Link
            href="/fasting/guide"
            className="inline-flex items-center justify-center gap-2 rounded-none border border-[var(--line-strong)] bg-transparent px-7 py-3.5 text-sm font-bold text-[var(--fg)] no-underline transition hover:border-[var(--purple)] hover:bg-[var(--surface-1)] hover:text-[var(--purple)]"
          >
            <BookOpen className="h-4 w-4" aria-hidden />
            <span>{FASTING_SCHEDULE.guideCtaLabel}</span>
          </Link>
        </div>
      </section>
    </>
  );
}

function GuideContent() {
  return (
    <>
      <section
        className="relative overflow-hidden border-b border-white/10 bg-[#0c0814] pt-32 pb-16 md:pt-40 md:pb-20"
        style={{
          backgroundImage:
            "radial-gradient(60% 90% at 50% 0%, rgba(99, 14, 212, 0.34) 0%, rgba(12, 8, 20, 0) 72%)",
        }}
      >
        <div className="mx-auto max-w-5xl px-5 text-center md:px-8">
          <div className="inline-block rounded-none bg-[#ffde59] px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0c0814]">
            {FASTING_GUIDE.badge}
          </div>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight !text-white sm:text-5xl md:text-6xl">
            {FASTING_GUIDE.title}
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 md:px-8 md:py-20">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <aside className="rounded-none border border-[var(--line-strong)] bg-[var(--surface-1)] p-7 lg:sticky lg:top-28 lg:col-span-4 lg:p-8">
            <h2 className="text-lg font-extrabold uppercase tracking-[0.08em] text-[var(--fg)]">
              {FASTING_GUIDE.introHeading}
            </h2>
            <p className="mt-4 text-sm leading-7 text-[var(--fg-soft)]">
              {FASTING_GUIDE.introBody}
            </p>
            <Link
              href="/fasting/schedule"
              className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-none bg-[#ffde59] px-5 py-3.5 text-sm font-extrabold text-[#0c0814] no-underline transition hover:bg-[#ffe785]"
            >
              <span>{FASTING_GUIDE.scheduleCtaLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </aside>

          <div className="relative lg:col-span-8">
            <div
              className="absolute top-6 bottom-6 left-5 w-0.5 bg-[#630ed4] md:left-6"
              aria-hidden
            />
            <ol className="space-y-8">
              {FASTING_GUIDE.steps.map((step) => {
                const useYellow = step.number % 2 === 0;
                return (
                  <li key={step.number} className="relative pl-14 md:pl-16">
                    <div
                      className={
                        useYellow
                          ? "absolute top-0 left-0 flex h-10 w-10 items-center justify-center rounded-none bg-[#ffde59] text-sm font-extrabold text-[#0c0814] md:h-12 md:w-12 md:text-base"
                          : "absolute top-0 left-0 flex h-10 w-10 items-center justify-center rounded-none bg-[#630ed4] text-sm font-extrabold text-white md:h-12 md:w-12 md:text-base"
                      }
                    >
                      {step.number}
                    </div>

                    <article className="rounded-none border border-[var(--line)] bg-[var(--surface-raised)] p-6 md:p-8">
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[var(--purple)]">
                        {step.label}
                      </p>
                      <h3 className="mt-1.5 text-xl font-extrabold tracking-tight text-[var(--fg)] md:text-2xl">
                        {step.title}
                      </h3>

                      {step.paragraphs?.map((paragraph) => (
                        <p
                          key={paragraph}
                          className="mt-4 text-sm leading-7 text-[var(--fg-soft)] md:text-[15px]"
                        >
                          {paragraph}
                        </p>
                      ))}

                      {step.bullets && step.bullets.length > 0 ? (
                        <ul className="mt-4 space-y-2.5 border-l-2 border-[#630ed4] pl-4 text-sm leading-7 text-[var(--fg-soft)] md:text-[15px]">
                          {step.bullets.map((bullet) => (
                            <li key={bullet}>{bullet}</li>
                          ))}
                        </ul>
                      ) : null}

                      {step.subsections?.map((sub) => (
                        <div
                          key={sub.heading}
                          className="mt-6 rounded-none border border-[var(--line)] border-l-2 border-l-[#630ed4] bg-[var(--surface-1)] p-5"
                        >
                          <h4 className="text-sm font-extrabold uppercase tracking-[0.08em] text-[var(--fg)]">
                            {sub.heading}
                          </h4>
                          {sub.paragraphs?.map((paragraph) => (
                            <p
                              key={paragraph}
                              className="mt-2.5 text-sm leading-7 text-[var(--fg-soft)] md:text-[15px]"
                            >
                              {paragraph}
                            </p>
                          ))}
                          {sub.bullets && sub.bullets.length > 0 ? (
                            <ul className="mt-3 space-y-2 border-l border-[var(--line-strong)] pl-4 text-sm leading-7 text-[var(--fg-soft)] md:text-[15px]">
                              {sub.bullets.map((bullet) => (
                                <li key={bullet}>{bullet}</li>
                              ))}
                            </ul>
                          ) : null}
                          {sub.closingParagraph ? (
                            <p className="mt-3.5 text-sm leading-7 text-[var(--fg-soft)] md:text-[15px]">
                              {sub.closingParagraph}
                            </p>
                          ) : null}
                        </div>
                      ))}
                    </article>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>
    </>
  );
}

export function FastingExperience({ page, schedule }: FastingExperienceProps) {
  const router = useRouter();
  const { fastingEnabled } = useSiteFeatures();
  const enabled = schedule ? schedule.isEnabled : fastingEnabled;

  useEffect(() => {
    if (!enabled) router.replace("/");
  }, [enabled, router]);

  if (!enabled) return null;

  return (
    <div className="min-h-screen bg-[var(--surface-0)] text-[var(--fg)]">
      <SiteHeader />
      <main>
        {page === "schedule" ? (
          <ScheduleContent schedule={schedule ?? DEFAULT_FASTING_SETTINGS} />
        ) : page === "booklet" ? (
          <BookletContent schedule={schedule ?? DEFAULT_FASTING_SETTINGS} />
        ) : (
          <GuideContent />
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
