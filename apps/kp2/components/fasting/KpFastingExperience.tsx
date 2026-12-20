"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useKpSiteFeatures } from "@/components/KpSiteFeaturesProvider";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { ThemeToggle } from "@/components/ThemeToggle";
import { withBasePath } from "@/lib/base-path";
import {
  DEFAULT_FASTING_SETTINGS,
  FASTING_GUIDE,
  FASTING_SCHEDULE,
  fastingToolbarLabel,
  resolveFastingCoverMediaType,
  type FastingSettings,
} from "../../../../shared/fasting";
import { FastingBookletViewer } from "../../../../shared/fasting/FastingBookletViewer";

interface KpFastingExperienceProps {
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

function KpScheduleContent({ schedule }: { schedule: FastingSettings }) {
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
    <div className="mx-auto max-w-lg overflow-hidden border-[3px] border-on-background bg-surface-container-low brutalist-shadow">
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
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolvedCoverUrl}
            alt={schedule.coverImageAlt || title}
            onError={handleCoverError}
            className="block h-auto w-full object-contain"
          />
        </>
      )}
    </div>
  ) : (
    <div
      className="mx-auto max-w-md border-[3px] border-on-background p-8 text-center brutalist-shadow md:p-12"
      style={{
        background: "linear-gradient(155deg, #630ed4 0%, #3d0787 52%, #270659 100%)",
      }}
    >
      <p className="inline-block -rotate-1 border-2 border-[#151218] bg-secondary-container px-3 py-1 font-label-comic text-[11px] font-extrabold uppercase tracking-[0.18em] !text-[#221b00]">
        {FASTING_SCHEDULE.coverBrandKp2}
      </p>
      <h2 className="mt-5 font-display-xl text-4xl uppercase leading-none tracking-[0.02em] !text-white md:text-5xl">
        {title}
      </h2>
      <p className="mt-4 inline-block border-2 border-white/40 bg-black/25 px-4 py-1.5 font-label-comic text-xs font-bold uppercase tracking-[0.12em] !text-white">
        {dateBadge}
      </p>
    </div>
  );

  return (
    <>
      <section
        className="relative overflow-hidden border-b-[3px] border-on-background bg-[#151218] pt-[72px]"
        style={{
          backgroundImage: "radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      >
        <div className="mx-auto max-w-5xl px-5 py-16 text-center md:px-8 md:py-22">
          <div className="inline-block -rotate-2 border-[3px] border-[#151218] bg-secondary-container px-4 py-1.5 font-label-comic text-xs font-extrabold uppercase tracking-[0.16em] !text-[#221b00] shadow-[4px_4px_0_#630ed4]">
            {dateBadge}
          </div>
          <h1 className="mt-6 font-display-xl text-5xl uppercase leading-none tracking-[0.02em] !text-white sm:text-6xl md:text-7xl">
            {title}
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-14 md:px-8 md:py-20">
        <div className="border-[3px] border-on-background bg-surface-container-lowest text-on-surface brutalist-shadow">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-on-background bg-surface-container-low px-5 py-3.5 md:px-7">
            <span className="font-label-comic text-xs font-extrabold uppercase tracking-[0.12em] text-on-surface-variant">
              {fastingToolbarLabel(dateBadge)}
            </span>
            <span
              className="inline-block h-3 w-3 border-2 border-on-background bg-primary"
              aria-hidden="true"
            />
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

            <div className="mt-9 flex flex-col items-stretch justify-center gap-4 sm:flex-row sm:items-center">
              {hasBooklet ? (
                <Link
                  href="/fasting/booklet"
                  className="kp-depth-button kp-button-purple inline-flex items-center justify-center gap-2 border-2 border-on-background px-7 py-3.5 font-body-md text-xs font-extrabold uppercase tracking-[0.12em] no-underline brutalist-shadow"
                >
                  <span
                    className="material-symbols-outlined text-[18px] leading-none"
                    aria-hidden="true"
                  >
                    auto_stories
                  </span>
                  <span>{FASTING_SCHEDULE.viewBookletLabel}</span>
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  title="Fasting booklet PDF will be linked from Content Studio when published"
                  className="kp-button-purple inline-flex cursor-not-allowed items-center justify-center gap-2 border-2 border-on-background px-7 py-3.5 font-body-md text-xs font-extrabold uppercase tracking-[0.12em] opacity-85 brutalist-shadow"
                >
                  <span
                    className="material-symbols-outlined text-[18px] leading-none"
                    aria-hidden="true"
                  >
                    auto_stories
                  </span>
                  <span>{FASTING_SCHEDULE.viewBookletLabel}</span>
                </button>
              )}

              <Link
                href="/fasting/guide"
                className="kp-depth-button kp-button-gold inline-flex items-center justify-center gap-2 border-2 border-on-background px-7 py-3.5 font-body-md text-xs font-extrabold uppercase tracking-[0.12em] no-underline brutalist-shadow"
              >
                <span
                  className="material-symbols-outlined text-[18px] leading-none"
                  aria-hidden="true"
                >
                  menu_book
                </span>
                <span>{FASTING_SCHEDULE.guideCtaLabel}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function KpBookletContent({ schedule }: { schedule: FastingSettings }) {
  const hasBooklet = Boolean(schedule.pdfUrl.trim());
  const dateBadge = schedule.dateBadge.trim() || FASTING_SCHEDULE.badge;
  const title = schedule.title.trim() || FASTING_SCHEDULE.title;
  const downloadLabel = schedule.downloadLabel.trim() || FASTING_SCHEDULE.downloadLabel;
  const inlinePdfHref = withBasePath("/api/fasting-booklet?inline=1");
  const downloadHref = withBasePath("/api/fasting-booklet");

  return (
    <>
      <section
        className="relative overflow-hidden border-b-[3px] border-on-background bg-[#151218] pt-[72px]"
        style={{
          backgroundImage: "radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      >
        <div className="mx-auto max-w-5xl px-5 py-10 text-center md:px-8 md:py-14">
          <Link
            href="/fasting/schedule"
            className="inline-flex items-center gap-1.5 font-label-comic text-xs font-extrabold uppercase tracking-[0.14em] !text-white/80 no-underline transition hover:!text-secondary-container"
          >
            <span className="material-symbols-outlined text-[16px] leading-none" aria-hidden="true">
              arrow_back
            </span>
            <span>Back to Fasting Schedule</span>
          </Link>
          <h1 className="mt-4 font-display-xl text-4xl uppercase leading-none tracking-[0.02em] !text-white sm:text-5xl md:text-6xl">
            {title}
          </h1>
          <div className="mt-4 inline-block -rotate-1 border-2 border-[#151218] bg-secondary-container px-3.5 py-1 font-label-comic text-xs font-extrabold uppercase tracking-[0.16em] !text-[#221b00] shadow-[3px_3px_0_#630ed4]">
            {dateBadge}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-12">
        {hasBooklet ? (
          <FastingBookletViewer pdfUrl={inlinePdfHref} title={title} variant="kp2" />
        ) : (
          <div className="border-[3px] border-on-background bg-surface-container-lowest p-10 text-center brutalist-shadow">
            <p className="font-display-lg text-xl uppercase text-on-surface">
              The fasting booklet PDF has not been published yet.
            </p>
            <p className="mt-2 text-sm text-on-surface-variant">
              Please check back soon or view the six-step Fasting Guide in the meantime.
            </p>
          </div>
        )}

        <div className="mt-8 flex flex-col items-stretch justify-center gap-4 sm:flex-row sm:items-center">
          {hasBooklet ? (
            <a
              href={downloadHref}
              download
              className="kp-depth-button kp-button-purple inline-flex items-center justify-center gap-2 border-2 border-on-background px-7 py-3.5 font-body-md text-xs font-extrabold uppercase tracking-[0.12em] no-underline brutalist-shadow"
            >
              <span
                className="material-symbols-outlined text-[18px] leading-none"
                aria-hidden="true"
              >
                download
              </span>
              <span>{downloadLabel}</span>
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="kp-button-purple inline-flex cursor-not-allowed items-center justify-center gap-2 border-2 border-on-background px-7 py-3.5 font-body-md text-xs font-extrabold uppercase tracking-[0.12em] opacity-85 brutalist-shadow"
            >
              <span
                className="material-symbols-outlined text-[18px] leading-none"
                aria-hidden="true"
              >
                download
              </span>
              <span>{downloadLabel}</span>
            </button>
          )}

          <Link
            href="/fasting/guide"
            className="kp-depth-button kp-button-gold inline-flex items-center justify-center gap-2 border-2 border-on-background px-7 py-3.5 font-body-md text-xs font-extrabold uppercase tracking-[0.12em] no-underline brutalist-shadow"
          >
            <span className="material-symbols-outlined text-[18px] leading-none" aria-hidden="true">
              menu_book
            </span>
            <span>{FASTING_SCHEDULE.guideCtaLabel}</span>
          </Link>
        </div>
      </section>
    </>
  );
}

function KpGuideContent() {
  return (
    <>
      <section
        className="relative overflow-hidden border-b-[3px] border-on-background bg-[#151218] pt-[72px]"
        style={{
          backgroundImage: "radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      >
        <div className="mx-auto max-w-5xl px-5 py-16 text-center md:px-8 md:py-22">
          <div className="inline-block -rotate-2 border-[3px] border-[#151218] bg-secondary-container px-4 py-1.5 font-label-comic text-xs font-extrabold uppercase tracking-[0.16em] !text-[#221b00] shadow-[4px_4px_0_#630ed4]">
            {FASTING_GUIDE.badge}
          </div>
          <h1 className="mt-6 font-display-xl text-5xl uppercase leading-none tracking-[0.02em] !text-white sm:text-6xl md:text-7xl">
            {FASTING_GUIDE.title}
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 md:px-8 md:py-20">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <aside className="border-[3px] border-[#151218] dark:border-on-background bg-secondary-container p-7 brutalist-shadow lg:sticky lg:top-24 lg:col-span-4 lg:p-8">
            <h2 className="font-display-lg text-3xl uppercase leading-[1.05] tracking-[0.01em] !text-[#221b00]">
              {FASTING_GUIDE.introHeading}
            </h2>
            <p className="mt-4 text-sm leading-7 font-medium !text-[#221b00]">
              {FASTING_GUIDE.introBody}
            </p>
            <Link
              href="/fasting/schedule"
              className="kp-depth-button kp-button-purple mt-7 inline-flex w-full items-center justify-center gap-2 border-2 border-[#151218] px-5 py-3.5 font-body-md text-xs font-extrabold uppercase tracking-[0.12em] !text-white no-underline shadow-[4px_4px_0_#151218]"
            >
              <span className="!text-white">{FASTING_GUIDE.scheduleCtaLabel}</span>
              <span
                className="material-symbols-outlined text-[18px] leading-none !text-white"
                aria-hidden="true"
              >
                arrow_forward
              </span>
            </Link>
          </aside>

          <div className="relative lg:col-span-8">
            <div
              className="absolute top-6 bottom-6 left-5 w-[3px] bg-primary md:left-6"
              aria-hidden="true"
            />
            <ol className="space-y-8">
              {FASTING_GUIDE.steps.map((step) => (
                <li key={step.number} className="relative pl-14 md:pl-16">
                  <div className="absolute top-0 left-0 flex h-10 w-10 items-center justify-center border-2 border-on-background bg-primary font-display-lg text-lg !text-white brutalist-shadow md:h-12 md:w-12 md:text-xl">
                    {step.number}
                  </div>

                  <article className="border-[3px] border-on-background bg-surface-container-lowest p-6 text-on-surface brutalist-shadow md:p-8">
                    <p className="font-label-comic text-xs font-extrabold uppercase tracking-[0.16em] text-primary dark:text-[#d2bbff]">
                      {step.label}
                    </p>
                    <h3 className="mt-1.5 font-display-lg text-2xl uppercase leading-[1.05] tracking-[0.01em] text-on-surface dark:text-[#ece6f0] md:text-3xl">
                      {step.title}
                    </h3>

                    {step.paragraphs?.map((paragraph) => (
                      <p
                        key={paragraph}
                        className="mt-4 text-sm leading-7 text-on-surface-variant dark:text-[#cac4d0] md:text-[15px]"
                      >
                        {paragraph}
                      </p>
                    ))}

                    {step.bullets && step.bullets.length > 0 ? (
                      <ul className="mt-4 space-y-2.5 border-l-[3px] border-primary pl-4 text-sm leading-7 text-on-surface-variant dark:text-[#cac4d0] md:text-[15px]">
                        {step.bullets.map((bullet) => (
                          <li key={bullet}>{bullet}</li>
                        ))}
                      </ul>
                    ) : null}

                    {step.subsections?.map((sub) => (
                      <div
                        key={sub.heading}
                        className="mt-6 border-2 border-on-background border-l-[5px] border-l-primary bg-surface-container-low p-5"
                      >
                        <h4 className="font-display-lg text-lg uppercase tracking-[0.02em] text-on-surface dark:text-[#ece6f0]">
                          {sub.heading}
                        </h4>
                        {sub.paragraphs?.map((paragraph) => (
                          <p
                            key={paragraph}
                            className="mt-2.5 text-sm leading-7 text-on-surface-variant dark:text-[#cac4d0] md:text-[15px]"
                          >
                            {paragraph}
                          </p>
                        ))}
                        {sub.bullets && sub.bullets.length > 0 ? (
                          <ul className="mt-3 space-y-2 border-l-2 border-outline pl-4 text-sm leading-7 text-on-surface-variant dark:text-[#cac4d0] md:text-[15px]">
                            {sub.bullets.map((bullet) => (
                              <li key={bullet}>{bullet}</li>
                            ))}
                          </ul>
                        ) : null}
                        {sub.closingParagraph ? (
                          <p className="mt-3.5 text-sm leading-7 text-on-surface-variant dark:text-[#cac4d0] md:text-[15px]">
                            {sub.closingParagraph}
                          </p>
                        ) : null}
                      </div>
                    ))}
                  </article>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </>
  );
}

export function KpFastingExperience({ page, schedule }: KpFastingExperienceProps) {
  const router = useRouter();
  const { fastingEnabled } = useKpSiteFeatures();
  const enabled = schedule ? schedule.isEnabled : fastingEnabled;

  useEffect(() => {
    if (!enabled) router.replace("/");
  }, [enabled, router]);

  if (!enabled) return null;

  return (
    <div className="min-h-screen overflow-x-hidden bg-background font-body-md text-on-surface">
      <SiteHeader />
      <main>
        {page === "schedule" ? (
          <KpScheduleContent schedule={schedule ?? DEFAULT_FASTING_SETTINGS} />
        ) : page === "booklet" ? (
          <KpBookletContent schedule={schedule ?? DEFAULT_FASTING_SETTINGS} />
        ) : (
          <KpGuideContent />
        )}
      </main>
      <SiteFooter />
      <ThemeToggle />
    </div>
  );
}
