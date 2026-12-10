"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { lockPageScroll } from "../../../../shared/lock-page-scroll";
import { KpSpotlightBackdropFX } from "@/components/spotlight/KpSpotlightBackdropFX";
import { KP2_SPOTLIGHT_THEMES } from "@/components/spotlight/kp2-spotlight-themes";
import {
  classifyRedirectUrl,
  detectVideoSource,
  type SpotlightCampaign,
  type SpotlightTheme,
} from "@/lib/spotlight";

interface KpSpotlightModalProps {
  campaign: SpotlightCampaign;
  open: boolean;
  onDismiss: () => void;
  onAction: () => void;
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
    >
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

function ArrowIcon({ external }: { external: boolean }) {
  return external ? (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
    >
      <path d="M14 4h6v6M10 14 20 4M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5" />
    </svg>
  ) : (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
    >
      <path d="M5 12h14M13 5l7 7-7 7" />
    </svg>
  );
}

function PlayIcon({ playing }: { playing: boolean }) {
  return playing ? (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
      <rect x="6" y="5" width="4" height="14" />
      <rect x="14" y="5" width="4" height="14" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
      <polygon points="7,5 19,12 7,19" />
    </svg>
  );
}

function VolumeIcon({ muted }: { muted: boolean }) {
  return muted ? (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
    >
      <path d="M11 5 6 9H2v6h4l5 4V5Z" />
      <path d="m22 9-6 6M16 9l6 6" />
    </svg>
  ) : (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
    >
      <path d="M11 5 6 9H2v6h4l5 4V5Z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
    </svg>
  );
}

function KpSeasonalHeroArtwork({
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
  const style = KP2_SPOTLIGHT_THEMES[theme];
  return (
    <div
      className={`relative flex w-full flex-col justify-between overflow-hidden ${style.heroClass} ${
        compact ? "h-full min-h-[240px] p-7 sm:p-10" : "min-h-[21rem] p-7 sm:min-h-[26rem] sm:p-12"
      }`}
    >
      {/* Comic halftone dot texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.65) 1px, transparent 1px)",
          backgroundSize: "10px 10px",
        }}
      />

      {/* Bold tilted stamp badge */}
      <div className="relative z-10 flex items-center justify-between gap-4">
        {dateBadge ? (
          <span
            className={`inline-flex items-center px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider ${style.badgeClass}`}
            style={{ fontFamily: "var(--font-space), monospace" }}
          >
            {dateBadge}
          </span>
        ) : (
          <span />
        )}
        <span
          aria-hidden="true"
          className="hidden rotate-[-4deg] border-[3px] border-[#151218] bg-[#ffde59] px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#151218] shadow-[4px_4px_0_#151218] sm:inline-block"
          style={{ fontFamily: "var(--font-space), monospace" }}
        >
          {style.stampText}
        </span>
      </div>

      <div className="relative z-10 mt-8 max-w-3xl">
        <h2
          className="text-4xl uppercase leading-[0.98] tracking-wide text-white sm:text-6xl"
          style={{ fontFamily: "var(--font-anton), system-ui, sans-serif" }}
        >
          {title}
        </h2>
      </div>
    </div>
  );
}

function KpPosterHero({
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

  const content = showImage ? (
    <div className="relative w-full overflow-hidden bg-black">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={effectiveUrl}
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
    </div>
  ) : (
    <KpSeasonalHeroArtwork
      theme={campaign.theme}
      title={campaign.title}
      dateBadge={campaign.dateBadge}
    />
  );

  if (!hasRedirect) {
    return <div className="border-b-[3px] border-[#151218]">{content}</div>;
  }

  return (
    <button
      type="button"
      onClick={onAction}
      className="group block w-full cursor-pointer border-b-[3px] border-[#151218] text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#ffde59]"
      aria-label={`${campaign.title} — ${campaign.ctaText || "Open details"}`}
    >
      {content}
    </button>
  );
}

function KpVideoHero({ campaign }: { campaign: SpotlightCampaign }) {
  const source = detectVideoSource(campaign.mediaUrl);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPlaying(!reduced);
    setMuted(true);
  }, [campaign.mediaUrl]);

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
      <div className="aspect-video w-full border-b-[3px] border-[#151218] bg-black">
        <KpSeasonalHeroArtwork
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
      <div className="relative aspect-video w-full border-b-[3px] border-[#151218] bg-black">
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
    <div className="relative aspect-video w-full border-b-[3px] border-[#151218] bg-black">
      <video
        ref={videoRef}
        src={source.src}
        playsInline
        loop
        muted={muted}
        autoPlay
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setFailedSrc(campaign.mediaUrl)}
        onClick={togglePlay}
        className="h-full w-full cursor-pointer object-cover"
      />
      <div className="absolute bottom-4 right-4 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? "Pause video" : "Play video"}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border-2 border-[#151218] bg-[#ffde59] text-[#151218] shadow-[3px_3px_0_#151218]"
        >
          <PlayIcon playing={playing} />
        </button>
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? "Unmute video" : "Mute video"}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border-2 border-[#151218] bg-white text-[#151218] shadow-[3px_3px_0_#151218]"
        >
          <VolumeIcon muted={muted} />
        </button>
      </div>
    </div>
  );
}

export function KpSpotlightModal({ campaign, open, onDismiss, onAction }: KpSpotlightModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onDismiss);
  closeRef.current = onDismiss;
  const [mounted, setMounted] = useState(false);
  const [failedPosterUrl, setFailedPosterUrl] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useLayoutEffect(() => {
    if (!open || !mounted) return;
    const trigger = document.activeElement as HTMLElement | null;
    const unlockScroll = lockPageScroll();
    const controls = () =>
      [
        ...(panelRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]',
        ) ?? []),
      ].filter((el) => el.getClientRects().length > 0);
    const focusFirst = () => (controls()[0] ?? panelRef.current)?.focus();
    focusFirst();
    const focusFrame = window.requestAnimationFrame(() => {
      if (!panelRef.current?.contains(document.activeElement)) focusFirst();
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeRef.current();
      }
      if (event.key === "Tab") {
        const items = controls();
        event.preventDefault();
        if (!items.length) {
          panelRef.current?.focus();
          return;
        }
        const index = items.findIndex((item) => item === document.activeElement);
        const next =
          index === -1
            ? event.shiftKey
              ? items.length - 1
              : 0
            : (index + (event.shiftKey ? -1 : 1) + items.length) % items.length;
        items[next]?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      unlockScroll();
      window.removeEventListener("keydown", onKeyDown, true);
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [open, mounted]);

  const style = KP2_SPOTLIGHT_THEMES[campaign.theme];
  const redirect = classifyRedirectUrl(campaign.redirectUrl);
  const hasRedirect = redirect.kind !== "none";
  const ctaLabel = campaign.ctaText || "Check It Out";
  const eyebrow = campaign.eyebrow || style.editionLabel;
  const isDarkSheet = campaign.theme === "nye";
  const hasImagePoster =
    campaign.mediaType === "poster" &&
    Boolean(campaign.mediaUrl && failedPosterUrl !== campaign.mediaUrl);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          key={campaign.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="fixed inset-0 z-[2000]"
          style={{ fontFamily: "var(--font-hanken), system-ui, sans-serif" }}
        >
          {/* Layer 1: Full-screen blurred backdrop */}
          <div
            aria-hidden="true"
            onClick={onDismiss}
            className="fixed inset-0 z-[2000] bg-black/70 backdrop-blur-[16px]"
          />

          {/* Layer 2: Unblurred full-screen snow / fireworks behind the modal */}
          <KpSpotlightBackdropFX theme={campaign.theme} />

          {/* Layer 3: Large scrollable KP2 Spotlight zine/newsletter */}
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
              ref={panelRef}
              tabIndex={-1}
              initial={{ opacity: 0, scale: 0.96, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 12 }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className={`relative flex max-h-[90svh] w-[min(94vw,68rem)] flex-col overflow-hidden outline-none ${style.sheetClass}`}
            >
              <header
                className={`sticky top-0 z-20 flex shrink-0 items-center justify-between gap-4 px-5 py-3.5 sm:px-8 ${style.mastheadClass}`}
              >
                <span
                  className="truncate text-xs font-bold uppercase tracking-[0.16em]"
                  style={{ fontFamily: "var(--font-space), monospace" }}
                >
                  {eyebrow}
                </span>
                <button
                  type="button"
                  onClick={onDismiss}
                  aria-label="Close KP2 spotlight"
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center border-2 border-white/80 bg-transparent text-white transition hover:bg-white hover:text-[#151218]"
                >
                  <CloseIcon />
                </button>
              </header>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                {campaign.mediaType === "video" ? (
                  <KpVideoHero campaign={campaign} />
                ) : (
                  <KpPosterHero
                    campaign={campaign}
                    hasRedirect={hasRedirect}
                    showImage={hasImagePoster}
                    onImageError={() => setFailedPosterUrl(campaign.mediaUrl)}
                    onAction={onAction}
                  />
                )}

                <div className="space-y-8 p-6 sm:space-y-10 sm:p-10 md:p-12">
                  <section
                    className={`flex flex-col gap-6 border-b-2 pb-8 lg:flex-row lg:items-end lg:justify-between ${
                      isDarkSheet ? "border-white/15" : "border-[#151218]/15"
                    }`}
                  >
                    <div className="max-w-2xl space-y-3">
                      {hasImagePoster || campaign.mediaType === "video" ? (
                        <>
                          {campaign.dateBadge ? (
                            <span
                              className={`inline-flex items-center px-3 py-1 text-xs font-bold uppercase tracking-wider ${style.badgeClass}`}
                              style={{ fontFamily: "var(--font-space), monospace" }}
                            >
                              {campaign.dateBadge}
                            </span>
                          ) : null}
                          <h2
                            id={titleId}
                            className="text-3xl uppercase leading-none tracking-wide sm:text-5xl"
                            style={{ fontFamily: "var(--font-anton), system-ui, sans-serif" }}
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
                          className={`text-base font-medium leading-relaxed sm:text-lg ${
                            isDarkSheet ? "text-white/85" : "text-[#2c2836]"
                          }`}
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
                          className={`inline-flex cursor-pointer items-center justify-center gap-2 px-6 py-3.5 text-sm font-black uppercase tracking-wider transition ${style.ctaClass}`}
                          style={{ fontFamily: "var(--font-space), monospace" }}
                        >
                          <span>{ctaLabel}</span>
                          <ArrowIcon external={redirect.kind === "external"} />
                        </button>
                      ) : null}
                    </div>
                  </section>

                  {campaign.details?.length ? (
                    <section
                      aria-label="Key event details"
                      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
                    >
                      {campaign.details.map((item, index) => (
                        <div
                          key={`${item.label}-${index}`}
                          className={`p-4 ${style.detailCardClass}`}
                        >
                          {item.label ? (
                            <p
                              className="text-[11px] font-bold uppercase tracking-widest opacity-65"
                              style={{ fontFamily: "var(--font-space), monospace" }}
                            >
                              {item.label}
                            </p>
                          ) : null}
                          {item.value ? (
                            <p className="mt-1.5 text-sm font-bold leading-snug">{item.value}</p>
                          ) : null}
                        </div>
                      ))}
                    </section>
                  ) : null}

                  {campaign.body ? (
                    <section className="max-w-3xl space-y-3">
                      <p
                        className="text-xs font-bold uppercase tracking-[0.18em] opacity-65"
                        style={{ fontFamily: "var(--font-space), monospace" }}
                      >
                        The Word for This Season
                      </p>
                      <div
                        className={`space-y-4 text-base leading-relaxed sm:text-[1.06rem] ${
                          isDarkSheet ? "text-white/85" : "text-[#2c2836]"
                        }`}
                      >
                        {campaign.body.split(/\n{2,}/).map((paragraph, index) => (
                          <p key={index}>{paragraph}</p>
                        ))}
                      </div>
                    </section>
                  ) : null}

                  {campaign.highlights?.length ? (
                    <section className="space-y-4">
                      <div className="flex items-baseline justify-between gap-4">
                        <h3
                          className="text-2xl uppercase tracking-wide sm:text-3xl"
                          style={{ fontFamily: "var(--font-anton), system-ui, sans-serif" }}
                        >
                          Line-Up &amp; Moments
                        </h3>
                        <span
                          className="text-xs font-bold uppercase tracking-widest opacity-60"
                          style={{ fontFamily: "var(--font-space), monospace" }}
                        >
                          Run of Night
                        </span>
                      </div>
                      <div className="grid gap-4 md:grid-cols-2">
                        {campaign.highlights.map((item, index) => (
                          <article
                            key={`${item.title}-${index}`}
                            className={`p-5 ${style.highlightCardClass}`}
                          >
                            {item.time ? (
                              <span
                                className={`inline-block px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${style.highlightTimeClass}`}
                                style={{ fontFamily: "var(--font-space), monospace" }}
                              >
                                {item.time}
                              </span>
                            ) : null}
                            {item.title ? (
                              <h4 className="mt-2.5 text-lg font-extrabold leading-tight">
                                {item.title}
                              </h4>
                            ) : null}
                            {item.detail ? (
                              <p className="mt-1.5 text-sm leading-relaxed opacity-80">
                                {item.detail}
                              </p>
                            ) : null}
                          </article>
                        ))}
                      </div>
                    </section>
                  ) : null}

                  <section
                    className={`flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8 ${style.closingCardClass}`}
                  >
                    <div className="max-w-xl space-y-1.5">
                      <p
                        className="text-xs font-bold uppercase tracking-[0.16em] text-[#ffde59]"
                        style={{ fontFamily: "var(--font-space), monospace" }}
                      >
                        Pull Up With Your Crew
                      </p>
                      <p className="text-sm font-medium leading-relaxed text-white/95 sm:text-base">
                        {campaign.closingNote ||
                          "Bring a friend and join your nearest KP2 fellowship this season."}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-3">
                      {hasRedirect ? (
                        <button
                          type="button"
                          onClick={onAction}
                          className={`inline-flex cursor-pointer items-center justify-center gap-2 px-5 py-3 text-xs font-black uppercase tracking-wider transition ${style.ctaClass}`}
                          style={{ fontFamily: "var(--font-space), monospace" }}
                        >
                          <span>{ctaLabel}</span>
                          <ArrowIcon external={redirect.kind === "external"} />
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={onDismiss}
                        className={`inline-flex cursor-pointer items-center justify-center px-4 py-3 text-xs font-bold uppercase tracking-wider transition ${style.secondaryBtnClass}`}
                        style={{ fontFamily: "var(--font-space), monospace" }}
                      >
                        Back to KP2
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
