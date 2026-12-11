"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  Calendar,
  ExternalLink,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SpotlightBackdropFX } from "@/components/spotlight/SpotlightBackdropFX";
import { SPOTLIGHT_THEME_STYLES } from "@/components/spotlight/spotlight-themes";
import { cdnImage, cdnSrcSet } from "@/lib/image-cdn";
import {
  classifyRedirectUrl,
  detectVideoSource,
  type SpotlightCampaign,
  type SpotlightTheme,
} from "@/lib/spotlight";
import { useDialog } from "@/lib/use-dialog";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";

interface SpotlightModalProps {
  campaign: SpotlightCampaign;
  open: boolean;
  onDismiss: () => void;
  onAction: () => void;
}

function SeasonalHeroArtwork({
  theme,
  title,
  dateBadge,
  compact = false,
}: {
  theme: SpotlightTheme;
  title: string;
  dateBadge: string;
  compact?: boolean;
}) {
  const style = SPOTLIGHT_THEME_STYLES[theme];

  return (
    <div
      className={`relative flex w-full flex-col justify-end overflow-hidden ${style.heroArtworkClass} ${
        compact ? "h-full min-h-[240px] p-7 sm:p-10" : "min-h-[21rem] p-7 sm:min-h-[26rem] sm:p-12"
      }`}
    >
      {theme === "christmas" ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 960 420"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Architectural candlelit winter rings & subtle festive tree/starlight lines */}
          <circle cx="770" cy="96" r="148" fill="none" stroke={style.accentHex} strokeWidth="0.9" />
          <circle
            cx="770"
            cy="96"
            r="102"
            fill="none"
            stroke={style.accentHex}
            strokeWidth="0.7"
            strokeDasharray="4 8"
          />
          <circle
            cx="770"
            cy="96"
            r="54"
            fill="none"
            stroke={style.secondaryAccentHex}
            strokeWidth="1"
          />
          <line x1="770" y1="0" x2="770" y2="260" stroke={style.accentHex} strokeOpacity="0.35" />
          <line x1="600" y1="96" x2="940" y2="96" stroke={style.accentHex} strokeOpacity="0.35" />
          <path
            d="M40 385 L180 245 L265 330 L420 175 L590 345 L730 205 L920 390"
            fill="none"
            stroke={style.accentHex}
            strokeWidth="0.9"
            strokeOpacity="0.45"
          />
        </svg>
      ) : theme === "nye" ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 960 420"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-50"
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Midnight countdown meridian rings & celebratory rays */}
          <circle
            cx="780"
            cy="115"
            r="170"
            fill="none"
            stroke={style.accentHex}
            strokeWidth="0.9"
          />
          <circle
            cx="780"
            cy="115"
            r="118"
            fill="none"
            stroke={style.secondaryAccentHex}
            strokeWidth="1"
          />
          <circle cx="780" cy="115" r="64" fill="none" stroke={style.accentHex} strokeWidth="0.8" />
          {Array.from({ length: 12 }).map((_, index) => {
            const angle = (index * Math.PI) / 6;
            return (
              <line
                key={index}
                x1={780 + Math.cos(angle) * 76}
                y1={115 + Math.sin(angle) * 76}
                x2={780 + Math.cos(angle) * 195}
                y2={115 + Math.sin(angle) * 195}
                stroke={style.accentHex}
                strokeOpacity="0.35"
                strokeWidth="0.8"
              />
            );
          })}
          <text
            x="662"
            y="362"
            fill={style.accentHex}
            fillOpacity="0.14"
            fontSize="140"
            fontWeight="800"
            letterSpacing="-4"
          >
            2027
          </text>
        </svg>
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 960 420"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
          preserveAspectRatio="xMidYMid slice"
        >
          <circle cx="780" cy="96" r="148" fill="none" stroke={style.accentHex} strokeWidth="0.9" />
          <circle cx="780" cy="96" r="96" fill="none" stroke={style.accentHex} strokeWidth="0.7" />
        </svg>
      )}

      <div className="relative z-10 max-w-2xl space-y-3">
        {dateBadge ? (
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] ${style.badgeClass}`}
          >
            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>{dateBadge}</span>
          </span>
        ) : null}
        <h2 className="font-display text-3xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl">
          {title}
        </h2>
      </div>
    </div>
  );
}

function PosterHero({
  campaign,
  hasRedirect,
  showImage,
  onImageError,
  onAction,
}: {
  campaign: SpotlightCampaign;
  hasRedirect: boolean;
  showImage: boolean;
  onImageError: () => void;
  onAction: () => void;
}) {
  const [useDevLocal, setUseDevLocal] = useState(false);
  useEffect(() => {
    setUseDevLocal(false);
  }, [campaign.mediaUrl]);

  const devFallback =
    process.env.NODE_ENV === "development" &&
    campaign.mediaUrl.startsWith("https://images.kharis.org/site-media/")
      ? `http://localhost:3002/api/media/${campaign.mediaUrl.slice("https://images.kharis.org/".length)}`
      : null;
  const effectiveUrl = useDevLocal && devFallback ? devFallback : campaign.mediaUrl;

  const src = showImage ? cdnImage(effectiveUrl, { width: 1280, quality: 85 }) : "";
  const srcSet = showImage ? cdnSrcSet(effectiveUrl, [640, 960, 1280, 1600], { quality: 85 }) : "";

  const content = showImage ? (
    <div className="relative w-full overflow-hidden bg-black/45">
      {/* eslint-disable-next-line @next/next/no-img-element -- uses cdnImage/cdnSrcSet per AGENTS.md */}
      <img
        src={src}
        srcSet={srcSet || undefined}
        sizes="(max-width: 768px) 94vw, 1088px"
        alt={campaign.title}
        onError={() => {
          if (!useDevLocal && devFallback) {
            setUseDevLocal(true);
            return;
          }
          onImageError();
        }}
        className="max-h-[54svh] w-full object-cover object-[50%_22%] transition-transform duration-500 group-hover:scale-[1.015]"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 to-transparent" />
    </div>
  ) : (
    <SeasonalHeroArtwork
      theme={campaign.theme}
      title={campaign.title}
      dateBadge={campaign.dateBadge}
    />
  );

  if (!hasRedirect) {
    return <div className="relative overflow-hidden border-b border-white/10">{content}</div>;
  }

  return (
    <button
      type="button"
      onClick={onAction}
      className="group relative block w-full cursor-pointer overflow-hidden border-b border-white/10 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#ffde59]"
      aria-label={`${campaign.title} — ${campaign.ctaText || "View details"}`}
    >
      {content}
    </button>
  );
}

function VideoHero({
  campaign,
  reducedMotion,
}: {
  campaign: SpotlightCampaign;
  reducedMotion: boolean;
}) {
  const source = detectVideoSource(campaign.mediaUrl);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(!reducedMotion);
  const [muted, setMuted] = useState(true);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  useEffect(() => {
    setPlaying(!reducedMotion);
    setMuted(true);
  }, [campaign.mediaUrl, reducedMotion]);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play().catch(() => undefined);
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const el = videoRef.current;
    if (!el) return;
    const nextMuted = !muted;
    el.muted = nextMuted;
    setMuted(nextMuted);
  };

  if (source.kind === "none" || failedSrc === campaign.mediaUrl) {
    return (
      <div className="aspect-video w-full overflow-hidden border-b border-white/10 bg-black/50">
        <SeasonalHeroArtwork
          theme={campaign.theme}
          title={campaign.title}
          dateBadge={campaign.dateBadge}
          compact
        />
      </div>
    );
  }

  if (source.kind === "youtube" || source.kind === "vimeo") {
    return (
      <div className="relative aspect-video w-full overflow-hidden border-b border-white/10 bg-black">
        <iframe
          src={source.embedUrl}
          title={campaign.title}
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden border-b border-white/10 bg-black">
      <video
        ref={videoRef}
        src={source.src}
        playsInline
        loop
        muted={muted}
        autoPlay={!reducedMotion}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setFailedSrc(campaign.mediaUrl)}
        onClick={togglePlay}
        className="h-full w-full cursor-pointer object-cover"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
      <div className="absolute bottom-4 right-4 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? "Pause video" : "Play video"}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border border-white/25 bg-black/65 text-white backdrop-blur-sm transition hover:bg-black/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffde59]"
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? "Unmute video" : "Mute video"}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border border-white/25 bg-black/65 text-white backdrop-blur-sm transition hover:bg-black/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffde59]"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

export function SpotlightModal({ campaign, open, onDismiss, onAction }: SpotlightModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useDialog(open, onDismiss);
  const reducedMotion = usePrefersReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [failedPosterUrl, setFailedPosterUrl] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const themeStyle = SPOTLIGHT_THEME_STYLES[campaign.theme];
  const redirect = classifyRedirectUrl(campaign.redirectUrl);
  const hasRedirect = redirect.kind !== "none";
  const ctaLabel = campaign.ctaText || "Learn More";
  const eyebrow = campaign.eyebrow || themeStyle.editionLabel;
  const hasImagePoster =
    campaign.mediaType === "poster" &&
    Boolean(campaign.mediaUrl && failedPosterUrl !== campaign.mediaUrl);
  const hasNewsletterContent = Boolean(
    campaign.body ||
    campaign.details?.length ||
    campaign.highlights?.length ||
    campaign.closingNote,
  );

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          key={campaign.id}
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.05 : 0.24, ease: "easeOut" }}
          className="fixed inset-0 z-[2000]"
        >
          {/* Layer 1: Full-screen blurred glass backdrop covering the entire website */}
          <div
            aria-hidden="true"
            onClick={onDismiss}
            className="fixed inset-0 z-[2000] bg-black/68 backdrop-blur-[16px]"
          />

          {/* Layer 2: Crisp, unblurred snow or fireworks across the entire screen behind the sheet */}
          <SpotlightBackdropFX theme={campaign.theme} />

          {/* Layer 3: Centered large scrollable editorial Spotlight page */}
          <div
            onClick={(event) => {
              if (event.target === event.currentTarget) onDismiss();
            }}
            className="fixed inset-0 z-[2002] flex items-center justify-center p-3 sm:p-6 md:p-8"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={campaign.subtitle ? descriptionId : undefined}
          >
            <motion.div
              ref={dialogRef}
              tabIndex={-1}
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 12 }}
              transition={{
                duration: reducedMotion ? 0.05 : 0.28,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={`relative flex max-h-[90svh] w-[min(94vw,68rem)] flex-col overflow-hidden border shadow-[0_32px_96px_rgba(0,0,0,0.65)] outline-none ${themeStyle.sheetClass}`}
            >
              {/* Sticky masthead */}
              <header
                className={`sticky top-0 z-20 flex shrink-0 items-center justify-between gap-4 px-5 py-3.5 sm:px-8 ${themeStyle.mastheadClass}`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="truncate text-[11px] font-bold uppercase tracking-[0.2em] text-white/80">
                    {eyebrow}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onDismiss}
                  aria-label="Close spotlight"
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center border border-white/20 bg-white/5 text-white transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffde59]"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>

              {/* Scrollable mini-page / newsletter body */}
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                {campaign.mediaType === "video" ? (
                  <VideoHero campaign={campaign} reducedMotion={reducedMotion} />
                ) : (
                  <PosterHero
                    campaign={campaign}
                    hasRedirect={hasRedirect}
                    showImage={hasImagePoster}
                    onImageError={() => setFailedPosterUrl(campaign.mediaUrl)}
                    onAction={onAction}
                  />
                )}

                <div className="space-y-8 p-6 sm:space-y-10 sm:p-10 md:p-12">
                  {/* Lead summary & primary action bar */}
                  <section className="flex flex-col gap-6 border-b border-white/10 pb-8 lg:flex-row lg:items-end lg:justify-between">
                    <div className="max-w-2xl space-y-3">
                      {hasImagePoster || campaign.mediaType === "video" ? (
                        <>
                          {campaign.dateBadge ? (
                            <span
                              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] ${themeStyle.badgeClass}`}
                            >
                              <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden />
                              <span>{campaign.dateBadge}</span>
                            </span>
                          ) : null}
                          <h2
                            id={titleId}
                            className="font-display text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl"
                          >
                            {campaign.title}
                          </h2>
                        </>
                      ) : (
                        <h2 id={titleId} className="sr-only">
                          {campaign.title}
                        </h2>
                      )}

                      {campaign.subtitle ? (
                        <p
                          id={descriptionId}
                          className="text-base leading-relaxed text-white/85 sm:text-lg"
                        >
                          {campaign.subtitle}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {hasRedirect ? (
                        <button
                          type="button"
                          onClick={onAction}
                          className={`inline-flex cursor-pointer items-center justify-center gap-2 px-6 py-3.5 text-sm font-bold tracking-tight transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffde59] ${themeStyle.ctaClass}`}
                        >
                          <span>{ctaLabel}</span>
                          {redirect.kind === "external" ? (
                            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden />
                          ) : (
                            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
                          )}
                        </button>
                      ) : null}
                      {hasNewsletterContent ? (
                        <span className="inline-flex items-center gap-1.5 px-2 text-xs font-semibold text-white/55">
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden />
                          <span>Scroll for details</span>
                        </span>
                      ) : null}
                    </div>
                  </section>

                  {/* Quick details strip */}
                  {campaign.details?.length ? (
                    <section
                      aria-label="Event details"
                      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
                    >
                      {campaign.details.map((item, index) => (
                        <div
                          key={`${item.label}-${index}`}
                          className={`border p-4 ${themeStyle.detailTileClass}`}
                        >
                          {item.label ? (
                            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/55">
                              {item.label}
                            </p>
                          ) : null}
                          {item.value ? (
                            <p className="mt-1.5 text-sm font-semibold leading-snug text-white">
                              {item.value}
                            </p>
                          ) : null}
                        </div>
                      ))}
                    </section>
                  ) : null}

                  {/* Editorial newsletter message */}
                  {campaign.body ? (
                    <section className="max-w-3xl space-y-3">
                      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/55">
                        From the Kharis Family
                      </p>
                      <div className="space-y-4 text-[0.98rem] leading-[1.75] text-white/85 sm:text-[1.05rem]">
                        {campaign.body.split(/\n{2,}/).map((paragraph, index) => (
                          <p key={index}>{paragraph}</p>
                        ))}
                      </div>
                    </section>
                  ) : null}

                  {/* Programme / highlights grid */}
                  {campaign.highlights?.length ? (
                    <section className="space-y-4">
                      <div className="flex items-baseline justify-between gap-4">
                        <h3 className="font-display text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                          What to Expect
                        </h3>
                        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-white/50">
                          Programme Highlights
                        </span>
                      </div>
                      <div className="grid gap-4 md:grid-cols-2">
                        {campaign.highlights.map((item, index) => (
                          <article
                            key={`${item.title}-${index}`}
                            className={`border p-5 transition ${themeStyle.highlightCardClass}`}
                          >
                            {item.time ? (
                              <p
                                className={`text-xs font-bold uppercase tracking-[0.16em] ${themeStyle.highlightTimeClass}`}
                              >
                                {item.time}
                              </p>
                            ) : null}
                            {item.title ? (
                              <h4 className="mt-1.5 font-display text-base font-extrabold text-white">
                                {item.title}
                              </h4>
                            ) : null}
                            {item.detail ? (
                              <p className="mt-1.5 text-sm leading-relaxed text-white/75">
                                {item.detail}
                              </p>
                            ) : null}
                          </article>
                        ))}
                      </div>
                    </section>
                  ) : null}

                  {/* Seasonal closing banner & footer actions */}
                  <section
                    className={`flex flex-col gap-5 border p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8 ${themeStyle.closingBoxClass}`}
                  >
                    <div className="max-w-xl space-y-1.5">
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/60">
                        Join Us This Season
                      </p>
                      <p className="text-sm leading-relaxed text-white/90 sm:text-base">
                        {campaign.closingNote ||
                          "We would love to welcome you and your loved ones at your nearest Kharis branch."}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-3">
                      {hasRedirect ? (
                        <button
                          type="button"
                          onClick={onAction}
                          className={`inline-flex cursor-pointer items-center justify-center gap-2 px-5 py-3 text-sm font-bold tracking-tight transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffde59] ${themeStyle.ctaClass}`}
                        >
                          <span>{ctaLabel}</span>
                          {redirect.kind === "external" ? (
                            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden />
                          ) : (
                            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
                          )}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={onDismiss}
                        className={`inline-flex cursor-pointer items-center justify-center border px-4 py-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffde59] ${themeStyle.secondaryBtnClass}`}
                      >
                        Back to Website
                      </button>
                    </div>
                  </section>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
