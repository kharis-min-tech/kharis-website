"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { lockPageScroll } from "../../../../shared/lock-page-scroll";
import { Aurora } from "../../../../shared/react-bits/Aurora";
import { BlurText } from "../../../../shared/react-bits/BlurText";
import { SpotlightCard } from "../../../../shared/react-bits/SpotlightCard";
import { KpSpotlightBackdropFX } from "@/components/spotlight/KpSpotlightBackdropFX";
import { KP2_SPOTLIGHT_THEMES } from "@/components/spotlight/kp2-spotlight-themes";
import {
  classifyRedirectUrl,
  detectVideoSource,
  resolveSpotlightMedia,
  type SpotlightCampaign,
  type SpotlightMediaItem,
  type SpotlightTheme,
} from "@/lib/spotlight";

const KP2_CHRISTMAS_PASTORS_ARTWORK_URL =
  "https://images.kharis.org/site-images/main/939d8adec4ef06d9/leadership/pastors-david-awo-1.jpg";
const KP2_CHRISTMAS_PASTORS_ARTWORK_ALT = "Revs. David & Awo Antwi";

const R2_IMAGE_HOST = "https://images.kharis.org/";

function resizeR2Image(src: string, width: number, quality = 85): string {
  if (!src.startsWith(R2_IMAGE_HOST) || src.includes("/cdn-cgi/image/")) return src;
  return `${R2_IMAGE_HOST}cdn-cgi/image/width=${width},quality=${quality},fit=scale-down,format=auto/${src.slice(R2_IMAGE_HOST.length)}`;
}

interface KpSpotlightModalProps {
  campaign: SpotlightCampaign;
  open: boolean;
  onDismiss: () => void;
  onAction: (overrideUrl?: string) => void;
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

function FullscreenIcon({ active }: { active: boolean }) {
  return active ? (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
    >
      <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
    </svg>
  ) : (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
    >
      <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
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
        {!compact && dateBadge ? (
          <span
            className={`inline-flex items-center px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider ${style.badgeClass}`}
            style={{ fontFamily: "var(--font-space), monospace", color: "#151218" }}
          >
            {dateBadge}
          </span>
        ) : (
          <span />
        )}
        <span
          aria-hidden="true"
          className="hidden rotate-[-4deg] border-[3px] border-[#151218] bg-[#ffde59] px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#151218] shadow-[4px_4px_0_#151218] sm:inline-block"
          style={{ fontFamily: "var(--font-space), monospace", color: "#151218" }}
        >
          {style.stampText}
        </span>
      </div>

      {!compact ? (
        <div className="relative z-10 mt-8 max-w-3xl">
          <h2
            className="text-4xl uppercase leading-[0.98] tracking-wide text-white sm:text-6xl"
            style={{ fontFamily: "var(--font-anton), system-ui, sans-serif" }}
          >
            {title}
          </h2>
        </div>
      ) : null}
    </div>
  );
}

function useKpContainerFullscreen(
  containerRef: React.RefObject<HTMLDivElement | null>,
  videoRef?: React.RefObject<HTMLVideoElement | null>,
) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const syncFullscreen = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      const active = doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
      setIsFullscreen(Boolean(active && active === containerRef.current));
    };
    const onWebkitEnd = () => setIsFullscreen(false);
    const videoEl = videoRef?.current;

    document.addEventListener("fullscreenchange", syncFullscreen);
    document.addEventListener("webkitfullscreenchange", syncFullscreen);
    videoEl?.addEventListener("webkitendfullscreen", onWebkitEnd);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen);
      document.removeEventListener("webkitfullscreenchange", syncFullscreen);
      videoEl?.removeEventListener("webkitendfullscreen", onWebkitEnd);
    };
  }, [containerRef, videoRef]);

  const toggleFullscreen = () => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const active = doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
    if (active) {
      if (doc.exitFullscreen) {
        void doc.exitFullscreen().catch(() => undefined);
      } else {
        doc.webkitExitFullscreen?.();
      }
      return;
    }

    const container = containerRef.current as
      (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void }) | null;
    const video = videoRef?.current as
      (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (container?.requestFullscreen) {
      void container.requestFullscreen().catch(() => undefined);
    } else if (container?.webkitRequestFullscreen) {
      void container.webkitRequestFullscreen();
    } else if (video?.webkitEnterFullscreen) {
      video.webkitEnterFullscreen();
    }
  };

  return { isFullscreen, toggleFullscreen };
}

function KpVideoHero({
  campaign,
  mediaUrlOverride,
  framed = false,
  loop = true,
  onEnded,
}: {
  campaign: SpotlightCampaign;
  mediaUrlOverride?: string;
  framed?: boolean;
  loop?: boolean;
  onEnded?: () => void;
}) {
  const rawUrl = mediaUrlOverride ?? campaign.mediaUrl;
  const source = detectVideoSource(rawUrl);
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const { isFullscreen, toggleFullscreen } = useKpContainerFullscreen(containerRef, videoRef);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPlaying(!reduced);
    setMuted(true);
    setFailedSrc(null);
  }, [rawUrl]);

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

  if (source.kind === "none" || failedSrc === rawUrl) {
    return (
      <div
        className={`aspect-video w-full bg-black ${
          framed
            ? "border-b-[3px] border-[#151218] lg:border-b-0"
            : "border-b-[3px] border-[#151218]"
        }`}
      >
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
      <div
        className={`relative aspect-video w-full bg-black ${
          framed
            ? "border-b-[3px] border-[#151218] lg:border-b-0"
            : "border-b-[3px] border-[#151218]"
        }`}
      >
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
    <div
      ref={containerRef}
      className={`group relative aspect-video w-full bg-black ${
        framed ? "border-b-[3px] border-[#151218] lg:border-b-0" : "border-b-[3px] border-[#151218]"
      }`}
    >
      <video
        ref={videoRef}
        src={source.src}
        playsInline
        loop={loop}
        muted={muted}
        autoPlay
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={onEnded}
        onError={() => setFailedSrc(rawUrl)}
        onClick={togglePlay}
        className={`h-full w-full cursor-pointer ${isFullscreen ? "object-contain" : "object-cover"}`}
      />
      <div className="absolute bottom-4 right-4 z-10 flex items-center gap-2 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? "Pause video" : "Play video"}
          className={`inline-flex h-10 w-10 cursor-pointer items-center justify-center border-2 border-[#151218] text-[#151218] shadow-[3px_3px_0_#151218] ${
            campaign.theme === "christmas" ? "bg-[#A8E42C]" : "bg-[#ffde59]"
          }`}
          style={{ color: "#151218" }}
        >
          <PlayIcon playing={playing} />
        </button>
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? "Unmute video" : "Mute video"}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border-2 border-[#151218] bg-white text-[#151218] shadow-[3px_3px_0_#151218]"
          style={{ backgroundColor: "#ffffff", color: "#151218" }}
        >
          <VolumeIcon muted={muted} />
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border-2 border-[#151218] bg-white text-[#151218] shadow-[3px_3px_0_#151218]"
          style={{ backgroundColor: "#ffffff", color: "#151218" }}
        >
          <FullscreenIcon active={isFullscreen} />
        </button>
      </div>
    </div>
  );
}

function KpMediaSwitcherBar({
  items,
  activeIndex,
  christmas,
  onSelect,
}: {
  items: SpotlightMediaItem[];
  activeIndex: number;
  christmas: boolean;
  onSelect: (index: number) => void;
}) {
  if (items.length <= 1) return null;
  return (
    <div
      role="tablist"
      aria-label="KP2 spotlight media selector"
      className="flex flex-wrap items-center gap-2 px-4 pt-3 lg:px-0"
    >
      {items.map((item, index) => {
        const active = index === activeIndex;
        const customLabel = item.label?.trim() ?? "";

        if (!customLabel) {
          return (
            <button
              key={`${item.url}-${index}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`Media ${index + 1}`}
              onClick={() => onSelect(index)}
              style={{
                fontFamily: "var(--font-space), monospace",
                ...(active ? { color: "#151218" } : {}),
              }}
              className={`inline-flex h-10 w-10 cursor-pointer items-center justify-center border-2 text-xs font-black transition ${
                active
                  ? christmas
                    ? "border-[#151218] bg-[#A8E42C] text-[#151218] shadow-[3px_3px_0_#151218]"
                    : "border-[#151218] bg-[#ffde59] text-[#151218] shadow-[3px_3px_0_#151218]"
                  : "border-white/30 bg-black/45 text-white hover:bg-white/15"
              }`}
            >
              {index + 1}
            </button>
          );
        }

        return (
          <button
            key={`${item.url}-${index}`}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(index)}
            style={{
              fontFamily: "var(--font-space), monospace",
              ...(active ? { color: "#151218" } : {}),
            }}
            className={`inline-flex min-h-10 max-w-full cursor-pointer items-center gap-2 border-2 px-3 py-2 text-left text-xs font-bold uppercase tracking-wider transition ${
              active
                ? christmas
                  ? "border-[#151218] bg-[#A8E42C] text-[#151218] shadow-[3px_3px_0_#151218]"
                  : "border-[#151218] bg-[#ffde59] text-[#151218] shadow-[3px_3px_0_#151218]"
                : "border-white/30 bg-black/45 text-white hover:bg-white/15"
            }`}
          >
            <span
              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center border border-[#151218] text-[10px] font-black ${
                active ? "bg-[#151218] text-white" : "bg-white/15 text-white"
              }`}
              style={active ? { backgroundColor: "#151218", color: "#ffffff" } : undefined}
            >
              {index + 1}
            </span>
            <span className="truncate">{customLabel}</span>
          </button>
        );
      })}
    </div>
  );
}

function KpSpotlightHero({
  campaign,
  style,
  titleId,
  descriptionId,
  hasRedirect,
  ctaLabel,
  onAction,
}: {
  campaign: SpotlightCampaign;
  style: (typeof KP2_SPOTLIGHT_THEMES)[SpotlightTheme];
  titleId: string;
  descriptionId: string;
  hasRedirect: boolean;
  ctaLabel: string;
  onAction: () => void;
}) {
  const noiseId = useId();
  const isChristmas = campaign.theme === "christmas";
  const isDarkSheet = campaign.theme === "nye";
  const mediaItems = resolveSpotlightMedia(campaign);
  const hasCustomMedia = mediaItems.length > 0;
  const [activeIndex, setActiveIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [useDevLocal, setUseDevLocal] = useState(false);
  const [failedPosterUrl, setFailedPosterUrl] = useState<string | null>(null);
  const [fallbackFailed, setFallbackFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const fallbackPosterRef = useRef<HTMLDivElement>(null);
  const { isFullscreen: isPosterFullscreen, toggleFullscreen: togglePosterFullscreen } =
    useKpContainerFullscreen(fallbackPosterRef);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    setActiveIndex(0);
    setUseDevLocal(false);
    setFailedPosterUrl(null);
    setFallbackFailed(false);
  }, [campaign.id, mediaItems.length]);

  const safeIndex = activeIndex < mediaItems.length ? activeIndex : 0;
  const activeItem = mediaItems[safeIndex];
  const isMulti = mediaItems.length > 1;

  useEffect(() => {
    if (!isMulti || reducedMotion || hovered) return;
    if (!activeItem || activeItem.kind !== "poster") return;
    const timer = window.setTimeout(() => {
      setActiveIndex((current) => (current + 1) % mediaItems.length);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [isMulti, reducedMotion, hovered, activeItem, safeIndex, mediaItems.length]);

  const activePosterUrl = activeItem?.kind === "poster" ? activeItem.url : "";
  useEffect(() => {
    setUseDevLocal(false);
  }, [activePosterUrl]);

  const devFallback =
    process.env.NODE_ENV === "development" &&
    activePosterUrl.startsWith("https://images.kharis.org/site-media/")
      ? `http://localhost:3002/api/media/${activePosterUrl.slice("https://images.kharis.org/".length)}`
      : null;

  const hasValidActivePoster = Boolean(activePosterUrl) && failedPosterUrl !== activePosterUrl;
  const canUseChristmasFallback = isChristmas && !fallbackFailed;
  const rawImageUrl = hasValidActivePoster
    ? useDevLocal && devFallback
      ? devFallback
      : activePosterUrl
    : canUseChristmasFallback
      ? KP2_CHRISTMAS_PASTORS_ARTWORK_URL
      : "";
  const usingPastorsFallback = !hasValidActivePoster && canUseChristmasFallback;
  const showPosterImage = Boolean(
    rawImageUrl && (activeItem ? activeItem.kind === "poster" : canUseChristmasFallback),
  );

  const src = showPosterImage ? resizeR2Image(rawImageUrl, 960, 85) : "";
  const srcSet =
    showPosterImage && rawImageUrl.startsWith(R2_IMAGE_HOST)
      ? [480, 720, 960, 1280].map((w) => `${resizeR2Image(rawImageUrl, w, 85)} ${w}w`).join(", ")
      : "";

  const handleImageError = () => {
    if (hasValidActivePoster) {
      if (!useDevLocal && devFallback) {
        setUseDevLocal(true);
        return;
      }
      setFailedPosterUrl(activePosterUrl);
      return;
    }
    setFallbackFailed(true);
  };

  const mediaFrameBorder = isDarkSheet
    ? "lg:border-[3px] lg:border-[#ffde59]/45 lg:shadow-[8px_8px_0_#151218]"
    : "lg:border-[3px] lg:border-[#151218] lg:shadow-[8px_8px_0_#151218]";

  const auroraStops =
    campaign.theme === "christmas"
      ? ["#12BAFF", "#C084FC", "#12A82A"]
      : campaign.theme === "nye"
        ? ["#630ed4", "#ffde59", "#3b0764"]
        : campaign.theme === "announcement"
          ? ["#630ed4", "#ffde59", "#3a0782"]
          : ["#3f355c", "#ffde59", "#1f1a2c"];

  const posterContent = showPosterImage ? (
    <SpotlightCard
      frameless
      overlay
      spotlightColor="rgba(250, 204, 21, 0.18)"
      intensity={1}
      borderGlow={0.85}
      spotlightSize={320}
      softness={0.78}
      proximity={60}
      flare={false}
      className={
        isMulti
          ? `mx-auto w-fit max-w-full ${mediaFrameBorder}`
          : `w-full lg:aspect-[4/3] lg:max-h-[520px] ${mediaFrameBorder}`
      }
    >
      <div
        ref={fallbackPosterRef}
        className={`group relative overflow-hidden ${
          isPosterFullscreen
            ? "flex h-full w-full items-center justify-center bg-black"
            : isMulti
              ? "w-fit max-w-full bg-transparent"
              : "h-full w-full bg-black"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          srcSet={srcSet || undefined}
          sizes="(max-width: 1023px) 96vw, 760px"
          alt={usingPastorsFallback ? KP2_CHRISTMAS_PASTORS_ARTWORK_ALT : campaign.title}
          onError={handleImageError}
          className={`block transition-transform duration-500 ${
            isPosterFullscreen
              ? "h-full w-full object-contain"
              : isMulti
                ? "max-h-[54svh] w-full object-contain lg:max-h-[500px] lg:w-auto lg:max-w-full"
                : "max-h-[54svh] w-full object-cover object-[50%_22%] group-hover:scale-[1.02] lg:h-full lg:max-h-none"
          }`}
        />
        {isMulti ? (
          <div className="absolute bottom-4 right-4 z-10 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                togglePosterFullscreen();
              }}
              aria-label={isPosterFullscreen ? "Exit fullscreen" : "View image fullscreen"}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border-2 border-[#151218] bg-white text-[#151218] shadow-[3px_3px_0_#151218]"
              style={{ backgroundColor: "#ffffff", color: "#151218" }}
            >
              <FullscreenIcon active={isPosterFullscreen} />
            </button>
          </div>
        ) : null}
      </div>
    </SpotlightCard>
  ) : (
    <SpotlightCard
      frameless
      overlay
      spotlightColor="rgba(250, 204, 21, 0.18)"
      intensity={1}
      borderGlow={0.85}
      spotlightSize={320}
      softness={0.78}
      proximity={60}
      flare={false}
      className={`lg:aspect-[4/3] lg:max-h-[520px] ${mediaFrameBorder}`}
    >
      <KpSeasonalHeroArtwork
        theme={campaign.theme}
        title={campaign.title}
        dateBadge={campaign.dateBadge}
        compact
      />
    </SpotlightCard>
  );

  return (
    <section
      className={`relative overflow-hidden ${
        isDarkSheet
          ? "lg:border-b-[3px] lg:border-[#ffde59]/35"
          : "lg:border-b-[3px] lg:border-[#151218]"
      } ${style.heroClass}`}
    >
      {/* Ambient Aurora shader backdrop (respects prefers-reduced-motion) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden mix-blend-screen lg:block"
      >
        <Aurora
          colorStops={auroraStops}
          amplitude={0.85}
          blend={0.62}
          speed={0.45}
          height={0.55}
          layers={2}
          opacity={0.32}
          mouseInteraction={false}
          paused={reducedMotion}
          intro={!reducedMotion}
        />
      </div>
      {/* Subtle KP2 halftone + dark tactile grain on desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden opacity-15 lg:block"
        style={{
          backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.65) 1px, transparent 1px)",
          backgroundSize: "10px 10px",
        }}
      />
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden h-full w-full opacity-[0.12] mix-blend-overlay lg:block"
      >
        <filter id={noiseId}>
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.8"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${noiseId})`} />
      </svg>

      {/* Mobile: single-column KP2 layout; Desktop (lg+): media-forward two-column split screen */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:items-center lg:gap-10 lg:px-10 lg:pb-10 lg:pt-14">
        {/* Media — top full-bleed on mobile, square-framed artwork on desktop */}
        <div
          className="order-1 lg:order-2"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          {(activeItem ? activeItem.kind === "video" : campaign.mediaType === "video") &&
          hasCustomMedia ? (
            <SpotlightCard
              frameless
              overlay
              spotlightColor="rgba(250, 204, 21, 0.18)"
              intensity={1}
              borderGlow={0.85}
              spotlightSize={320}
              softness={0.78}
              proximity={60}
              flare={false}
              className={`${mediaFrameBorder} [&>div]:lg:border-b-0`}
            >
              <KpVideoHero
                key={activeItem?.url ?? campaign.mediaUrl}
                campaign={campaign}
                mediaUrlOverride={activeItem?.url}
                framed
                loop={!isMulti}
                onEnded={
                  isMulti
                    ? () => setActiveIndex((current) => (current + 1) % mediaItems.length)
                    : undefined
                }
              />
            </SpotlightCard>
          ) : hasRedirect && !isMulti ? (
            <button
              type="button"
              onClick={onAction}
              className="group block w-full cursor-pointer border-b-[3px] border-[#151218] text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#ffde59] lg:border-b-0"
              aria-label={`${campaign.title} — ${ctaLabel}`}
            >
              {posterContent}
            </button>
          ) : (
            <div className="border-b-[3px] border-[#151218] lg:border-b-0">{posterContent}</div>
          )}
          <KpMediaSwitcherBar
            items={mediaItems}
            activeIndex={safeIndex}
            christmas={isChristmas}
            onSelect={setActiveIndex}
          />
        </div>

        {/* Copy & CTA — single-column block on mobile, left column on dark backdrop on desktop */}
        <div
          className={`order-2 flex flex-col justify-center space-y-5 border-b-2 p-6 sm:p-10 lg:order-1 lg:border-b-0 lg:bg-transparent lg:p-0 lg:text-white ${
            isDarkSheet
              ? "border-white/15 bg-[#140c26] text-white"
              : "border-[#151218]/15 bg-[#faf8ff] text-[#1a1622]"
          }`}
        >
          {campaign.dateBadge ? (
            <div>
              <span
                className={`inline-flex items-center px-3 py-1 text-xs font-bold uppercase tracking-wider ${style.badgeClass}`}
                style={{ fontFamily: "var(--font-space), monospace", color: "#151218" }}
              >
                {campaign.dateBadge}
              </span>
            </div>
          ) : null}

          <BlurText
            key={`${campaign.id}-${campaign.title}`}
            as="h2"
            id={titleId}
            text={campaign.title}
            trigger="load"
            animateBy="words"
            direction="top"
            delay={65}
            stepDuration={0.32}
            blur={8}
            distance={22}
            className={`text-3xl uppercase leading-[0.98] tracking-wide sm:text-5xl lg:text-[3.5rem] lg:leading-[0.98] ${
              isDarkSheet ? "text-white" : "text-[#1a1622] lg:text-white"
            }`}
            style={{ fontFamily: "var(--font-anton), system-ui, sans-serif" }}
          />

          {campaign.subtitle ? (
            <p
              id={descriptionId}
              className={`max-w-xl text-base font-medium leading-relaxed sm:text-lg ${
                isDarkSheet ? "text-white/85" : "text-[#2c2836] lg:text-white/88"
              }`}
            >
              {campaign.subtitle}
            </p>
          ) : null}

          {hasRedirect ? (
            <div className="pt-2">
              <button
                type="button"
                onClick={onAction}
                className={`inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center px-6 py-3.5 text-center text-sm font-black uppercase tracking-wider transition sm:w-auto lg:w-full lg:max-w-[25rem] ${style.ctaClass}`}
                style={{ fontFamily: "var(--font-space), monospace", color: "#151218" }}
              >
                <span>{ctaLabel}</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function KpSpotlightModal({ campaign, open, onDismiss, onAction }: KpSpotlightModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onDismiss);
  closeRef.current = onDismiss;
  const [mounted, setMounted] = useState(false);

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
  const closingRedirectUrl = campaign.closingRedirectUrl || "/branches";
  const closingRedirect = classifyRedirectUrl(closingRedirectUrl);
  const hasClosingRedirect = closingRedirect.kind !== "none";
  const closingCtaLabel = campaign.closingCtaText || "Find a Branch";
  const bodyHeading =
    campaign.bodyHeading !== undefined ? campaign.bodyHeading : "The Word for This Season";
  const closingHeading = campaign.closingHeading ?? "";
  const isDarkSheet = campaign.theme === "nye";
  const isChristmasLayout = campaign.theme === "christmas";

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
            className="fixed inset-0 z-[2002] flex items-center justify-center p-2.5 sm:p-4 md:p-5"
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
              className={`relative flex max-h-[92svh] w-[min(96vw,84rem)] flex-col overflow-hidden outline-none ${style.sheetClass}`}
            >
              {/* Floating close button (no masthead bar) */}
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Close KP2 spotlight"
                className="absolute right-3.5 top-3.5 z-30 inline-flex h-9 w-9 cursor-pointer items-center justify-center border-2 border-white/85 bg-[#151218]/80 text-white backdrop-blur-sm transition hover:bg-white hover:text-[#151218] sm:right-5 sm:top-4"
              >
                <CloseIcon />
              </button>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                <KpSpotlightHero
                  campaign={campaign}
                  style={style}
                  titleId={titleId}
                  descriptionId={descriptionId}
                  hasRedirect={hasRedirect}
                  ctaLabel={ctaLabel}
                  onAction={() => onAction()}
                />

                <div className="space-y-8 p-6 sm:space-y-10 sm:p-10 md:p-12">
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
                      {bodyHeading ? (
                        <p
                          className="text-xs font-bold uppercase tracking-[0.18em] opacity-65"
                          style={{ fontFamily: "var(--font-space), monospace" }}
                        >
                          {bodyHeading}
                        </p>
                      ) : null}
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
                                style={{
                                  fontFamily: "var(--font-space), monospace",
                                  ...(isChristmasLayout ? { color: "#151218" } : {}),
                                }}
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
                      {closingHeading ? (
                        <p
                          className={`text-xs font-bold uppercase tracking-[0.16em] ${
                            isChristmasLayout ? "text-[#A8E42C]" : "text-[#ffde59]"
                          }`}
                          style={{ fontFamily: "var(--font-space), monospace" }}
                        >
                          {closingHeading}
                        </p>
                      ) : null}
                      <p className="text-sm font-medium leading-relaxed text-white/95 sm:text-base">
                        {campaign.closingNote ||
                          "Bring a friend and join your nearest KP2 fellowship this season."}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-3">
                      {hasClosingRedirect ? (
                        <button
                          type="button"
                          onClick={() => onAction(closingRedirectUrl)}
                          className={`inline-flex cursor-pointer items-center justify-center gap-2 px-5 py-3 text-xs font-black uppercase tracking-wider transition ${style.ctaClass}`}
                          style={{ fontFamily: "var(--font-space), monospace", color: "#151218" }}
                        >
                          <span>{closingCtaLabel}</span>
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
