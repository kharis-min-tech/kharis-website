"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  Calendar,
  Maximize2,
  Minimize2,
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
import { Aurora } from "../../../../../shared/react-bits/Aurora";
import { BlurText } from "../../../../../shared/react-bits/BlurText";
import { SpotlightCard } from "../../../../../shared/react-bits/SpotlightCard";
import { cdnImage, cdnSrcSet } from "@/lib/image-cdn";
import {
  classifyRedirectUrl,
  detectVideoSource,
  resolveSpotlightMedia,
  type SpotlightCampaign,
  type SpotlightMediaItem,
  type SpotlightTheme,
} from "@/lib/spotlight";
import { useDialog } from "@/lib/use-dialog";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";

const CHRISTMAS_PASTORS_ARTWORK_URL =
  "https://images.kharis.org/site-images/main/939d8adec4ef06d9/leadership/pastors-david-awo-1.jpg";
const CHRISTMAS_PASTORS_ARTWORK_ALT = "Revs. David & Awo Antwi";

interface SpotlightModalProps {
  campaign: SpotlightCampaign;
  open: boolean;
  onDismiss: () => void;
  onAction: (overrideUrl?: string) => void;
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

      {!compact ? (
        <div className="relative z-10 max-w-2xl space-y-3">
          {dateBadge ? (
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] ${style.badgeClass}`}
            >
              <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span>{dateBadge}</span>
            </span>
          ) : null}
          <h2
            style={{ color: "#ffffff" }}
            className="font-display text-3xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl"
          >
            {title}
          </h2>
        </div>
      ) : null}
    </div>
  );
}

function useContainerFullscreen(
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

function VideoHero({
  campaign,
  mediaUrlOverride,
  reducedMotion,
  framed = false,
  loop = true,
  onEnded,
}: {
  campaign: SpotlightCampaign;
  mediaUrlOverride?: string;
  reducedMotion: boolean;
  framed?: boolean;
  loop?: boolean;
  onEnded?: () => void;
}) {
  const rawUrl = mediaUrlOverride ?? campaign.mediaUrl;
  const source = detectVideoSource(rawUrl);
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(!reducedMotion);
  const [muted, setMuted] = useState(true);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const { isFullscreen, toggleFullscreen } = useContainerFullscreen(containerRef, videoRef);

  useEffect(() => {
    setPlaying(!reducedMotion);
    setMuted(true);
    setFailedSrc(null);
  }, [rawUrl, reducedMotion]);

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
        className={`aspect-video w-full overflow-hidden bg-black/50 ${
          framed ? "border-b border-white/10 lg:border-b-0" : "border-b border-white/10"
        }`}
      >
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
      <div
        className={`relative aspect-video w-full overflow-hidden bg-black ${
          framed ? "border-b border-white/10 lg:border-b-0" : "border-b border-white/10"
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
      className={`group relative aspect-video w-full overflow-hidden bg-black ${
        framed ? "border-b border-white/10 lg:border-b-0" : "border-b border-white/10"
      }`}
    >
      <video
        ref={videoRef}
        src={source.src}
        playsInline
        loop={loop}
        muted={muted}
        autoPlay={!reducedMotion}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={onEnded}
        onError={() => setFailedSrc(rawUrl)}
        onClick={togglePlay}
        className={`h-full w-full cursor-pointer ${isFullscreen ? "object-contain" : "object-cover"}`}
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/25 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100" />
      <div className="absolute bottom-4 right-4 z-10 flex items-center gap-2 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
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
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border border-white/25 bg-black/65 text-white backdrop-blur-sm transition hover:bg-black/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffde59]"
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

function MediaSwitcherBar({
  items,
  activeIndex,
  theme,
  onSelect,
}: {
  items: SpotlightMediaItem[];
  activeIndex: number;
  theme: SpotlightTheme;
  onSelect: (index: number) => void;
}) {
  if (items.length <= 1) return null;

  const activeTabClass =
    theme === "christmas"
      ? "border-[#B27F49] bg-[#B27F49]/25 text-white"
      : theme === "nye"
        ? "border-[#ffde59] bg-[#ffde59]/20 text-white"
        : theme === "announcement"
          ? "border-[#c4a6ff] bg-[#630ed4]/35 text-white"
          : "border-white/70 bg-white/15 text-white";

  const activeBadgeClass =
    theme === "christmas"
      ? "bg-[#B27F49] text-[#141110]"
      : theme === "nye"
        ? "bg-[#ffde59] text-[#14111b]"
        : theme === "announcement"
          ? "bg-[#c4a6ff] text-[#14111b]"
          : "bg-white text-[#141418]";

  const activeNumberOnlyClass =
    theme === "christmas"
      ? "border-[#B27F49] bg-[#B27F49] text-[#141110]"
      : theme === "nye"
        ? "border-[#ffde59] bg-[#ffde59] text-[#14111b]"
        : theme === "announcement"
          ? "border-[#c4a6ff] bg-[#c4a6ff] text-[#14111b]"
          : "border-white bg-white text-[#141418]";

  return (
    <div
      role="tablist"
      aria-label="Spotlight media selector"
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
              className={`inline-flex h-10 w-10 cursor-pointer items-center justify-center border text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffde59] ${
                active
                  ? activeNumberOnlyClass
                  : "border-white/20 bg-black/40 text-white/75 hover:bg-white/10 hover:text-white"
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
            className={`inline-flex min-h-10 max-w-full cursor-pointer items-center gap-2 border px-3 py-2 text-left text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffde59] ${
              active
                ? activeTabClass
                : "border-white/15 bg-black/35 text-white/70 hover:bg-white/10 hover:text-white"
            }`}
          >
            <span
              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center text-[10px] font-bold ${
                active ? activeBadgeClass : "bg-white/10 text-white/80"
              }`}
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

function SpotlightHero({
  campaign,
  themeStyle,
  titleId,
  descriptionId,
  hasRedirect,
  ctaLabel,
  hasNewsletterContent,
  reducedMotion,
  onAction,
}: {
  campaign: SpotlightCampaign;
  themeStyle: (typeof SPOTLIGHT_THEME_STYLES)[SpotlightTheme];
  titleId: string;
  descriptionId: string;
  hasRedirect: boolean;
  ctaLabel: string;
  hasNewsletterContent: boolean;
  reducedMotion: boolean;
  onAction: () => void;
}) {
  const noiseId = useId();
  const isChristmas = campaign.theme === "christmas";
  const mediaItems = resolveSpotlightMedia(campaign);
  const hasCustomMedia = mediaItems.length > 0;
  const [activeIndex, setActiveIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [useDevLocal, setUseDevLocal] = useState(false);
  const [failedPosterUrl, setFailedPosterUrl] = useState<string | null>(null);
  const [fallbackFailed, setFallbackFailed] = useState(false);
  const fallbackPosterRef = useRef<HTMLDivElement>(null);
  const { isFullscreen: isPosterFullscreen, toggleFullscreen: togglePosterFullscreen } =
    useContainerFullscreen(fallbackPosterRef);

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
      ? CHRISTMAS_PASTORS_ARTWORK_URL
      : "";
  const usingPastorsFallback = !hasValidActivePoster && canUseChristmasFallback;
  const showPosterImage = Boolean(
    rawImageUrl && (activeItem ? activeItem.kind === "poster" : canUseChristmasFallback),
  );

  const src = showPosterImage ? cdnImage(rawImageUrl, { width: 960, quality: 85 }) : "";
  const srcSet = showPosterImage
    ? cdnSrcSet(rawImageUrl, [480, 720, 960, 1280], { quality: 85 })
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

  const mediaFrameBorder =
    campaign.theme === "christmas"
      ? "lg:border lg:border-[#B27F49]/40 lg:shadow-[0_24px_60px_rgba(0,0,0,0.52)]"
      : campaign.theme === "nye"
        ? "lg:border lg:border-[#ffde59]/35 lg:shadow-[0_24px_60px_rgba(0,0,0,0.58)]"
        : campaign.theme === "announcement"
          ? "lg:border lg:border-purple-300/35 lg:shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
          : "lg:border lg:border-white/20 lg:shadow-[0_24px_60px_rgba(0,0,0,0.52)]";

  const heroBorderClass =
    campaign.theme === "christmas"
      ? "border-b border-[#B27F49]/25"
      : campaign.theme === "nye" || campaign.theme === "announcement"
        ? "border-b border-purple-300/20"
        : "border-b border-white/12";

  const scrollHintClass =
    campaign.theme === "christmas"
      ? "text-[#efd0a2]/80"
      : campaign.theme === "nye"
        ? "text-[#ffde59]/80"
        : campaign.theme === "announcement"
          ? "text-purple-200/80"
          : "text-white/70";

  const auroraStops =
    campaign.theme === "christmas"
      ? ["#A0061B", "#B27F49", "#28604C"]
      : campaign.theme === "nye"
        ? ["#4c1d95", "#facc15", "#630ed4"]
        : campaign.theme === "announcement"
          ? ["#630ed4", "#c4a6ff", "#3b0764"]
          : ["#3f355c", "#facc15", "#1d1927"];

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
              : "h-full w-full bg-black/45"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- uses cdnImage/cdnSrcSet per AGENTS.md */}
        <img
          src={src}
          srcSet={srcSet || undefined}
          sizes="(max-width: 1023px) 96vw, 760px"
          alt={usingPastorsFallback ? CHRISTMAS_PASTORS_ARTWORK_ALT : campaign.title}
          onError={handleImageError}
          className={`block transition-transform duration-500 ${
            isPosterFullscreen
              ? "h-full w-full object-contain"
              : isMulti
                ? "max-h-[54svh] w-full object-contain lg:max-h-[500px] lg:w-auto lg:max-w-full"
                : "max-h-[54svh] w-full object-cover object-[50%_22%] group-hover:scale-[1.02] lg:h-full lg:max-h-none"
          }`}
        />
        {!isMulti ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/65 to-transparent lg:h-16 lg:from-black/35" />
        ) : (
          <div className="absolute bottom-4 right-4 z-10 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                togglePosterFullscreen();
              }}
              aria-label={isPosterFullscreen ? "Exit fullscreen" : "View image fullscreen"}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border border-white/25 bg-black/65 text-white backdrop-blur-sm transition hover:bg-black/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffde59]"
            >
              {isPosterFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>
          </div>
        )}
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
      <SeasonalHeroArtwork
        theme={campaign.theme}
        title={campaign.title}
        dateBadge={campaign.dateBadge}
        compact
      />
    </SpotlightCard>
  );

  return (
    <section
      className={`relative overflow-hidden ${heroBorderClass} ${themeStyle.heroArtworkClass}`}
    >
      {/* Ambient Aurora shader backdrop (respects prefers-reduced-motion) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 mix-blend-screen">
        <Aurora
          colorStops={auroraStops}
          amplitude={0.85}
          blend={0.62}
          speed={0.45}
          height={0.55}
          layers={2}
          opacity={0.34}
          mouseInteraction={false}
          paused={reducedMotion}
          intro={!reducedMotion}
        />
      </div>
      {/* Tactile dark velvet sheen & fine fabric grain */}
      {isChristmas ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(ellipse 95% 75% at 10% 88%, rgba(160, 6, 27, 0.56) 0%, transparent 62%), radial-gradient(ellipse 75% 70% at 88% 18%, rgba(40, 96, 76, 0.42) 0%, transparent 60%), linear-gradient(122deg, rgba(178, 127, 73, 0.14) 0%, rgba(12, 8, 10, 0.25) 42%, rgba(62, 86, 71, 0.24) 74%, rgba(160, 6, 27, 0.34) 100%)",
          }}
        />
      ) : null}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.14] mix-blend-overlay"
      >
        <filter id={noiseId}>
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${noiseId})`} />
      </svg>

      {/* Mobile: single-column stacked layout; Desktop (lg+): media-forward two-column split screen */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:items-center lg:gap-10 lg:px-10 lg:pb-10 lg:pt-14">
        {/* Artwork / Media — top full-bleed on mobile, large square-framed right-column media on desktop */}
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
              className={mediaFrameBorder}
            >
              <VideoHero
                key={activeItem?.url ?? campaign.mediaUrl}
                campaign={campaign}
                mediaUrlOverride={activeItem?.url}
                reducedMotion={reducedMotion}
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
              className="group relative block w-full cursor-pointer border-b border-white/15 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#ffde59] lg:border-b-0"
              aria-label={`${campaign.title} — ${ctaLabel}`}
            >
              {posterContent}
            </button>
          ) : (
            <div className="relative border-b border-white/15 lg:border-b-0">{posterContent}</div>
          )}
          <MediaSwitcherBar
            items={mediaItems}
            activeIndex={safeIndex}
            theme={campaign.theme}
            onSelect={setActiveIndex}
          />
        </div>

        {/* Copy & CTA — stacked below on mobile, left column on desktop */}
        <div className="order-2 flex flex-col justify-center space-y-5 p-6 sm:p-10 lg:order-1 lg:p-0">
          {campaign.dateBadge ? (
            <div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-[0.14em] ${themeStyle.badgeClass}`}
              >
                <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>{campaign.dateBadge}</span>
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
            style={{ color: "#ffffff" }}
            className="font-display text-3xl font-black leading-[1.04] tracking-[-0.025em] text-white sm:text-4xl lg:text-[3.25rem] lg:leading-[1.02]"
          />

          {campaign.subtitle ? (
            <p
              id={descriptionId}
              className="max-w-xl text-base leading-[1.68] text-white/88 sm:text-lg lg:text-[1.05rem]"
            >
              {campaign.subtitle}
            </p>
          ) : null}

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center lg:flex-col lg:items-start">
            {hasRedirect ? (
              <button
                type="button"
                onClick={onAction}
                className={`inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center rounded-[8px] px-6 py-3.5 text-center text-[0.95rem] font-bold tracking-tight transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffde59] sm:w-auto lg:w-full lg:max-w-[25rem] ${themeStyle.ctaClass}`}
              >
                <span>{ctaLabel}</span>
              </button>
            ) : null}
            {hasNewsletterContent ? (
              <span
                className={`inline-flex items-center gap-1.5 px-1 text-xs font-semibold ${scrollHintClass}`}
              >
                <ArrowDown className="h-3.5 w-3.5" aria-hidden />
                <span>Scroll for details</span>
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

export function SpotlightModal({ campaign, open, onDismiss, onAction }: SpotlightModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useDialog(open, onDismiss);
  const reducedMotion = usePrefersReducedMotion();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const themeStyle = SPOTLIGHT_THEME_STYLES[campaign.theme];
  const redirect = classifyRedirectUrl(campaign.redirectUrl);
  const hasRedirect = redirect.kind !== "none";
  const ctaLabel = campaign.ctaText || "Learn More";
  const closingRedirectUrl = campaign.closingRedirectUrl || "/locations";
  const closingRedirect = classifyRedirectUrl(closingRedirectUrl);
  const hasClosingRedirect = closingRedirect.kind !== "none";
  const closingCtaLabel = campaign.closingCtaText || "Find a Branch";
  const bodyHeading =
    campaign.bodyHeading !== undefined ? campaign.bodyHeading : "From the Kharis Family";
  const closingHeading =
    campaign.closingHeading !== undefined ? campaign.closingHeading : "Join Us This Season";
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
            className="fixed inset-0 z-[2002] flex items-center justify-center p-2.5 sm:p-4 md:p-5"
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
              className={`relative flex max-h-[92svh] w-[min(96vw,84rem)] flex-col overflow-hidden border shadow-[0_32px_96px_rgba(0,0,0,0.65)] outline-none ${themeStyle.sheetClass}`}
            >
              {/* Floating close button (no masthead bar) */}
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Close spotlight"
                className="absolute right-3.5 top-3.5 z-30 inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-white/25 bg-black/55 text-white backdrop-blur-md transition hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffde59] sm:right-5 sm:top-4"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Scrollable mini-page / newsletter body */}
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                <SpotlightHero
                  campaign={campaign}
                  themeStyle={themeStyle}
                  titleId={titleId}
                  descriptionId={descriptionId}
                  hasRedirect={hasRedirect}
                  ctaLabel={ctaLabel}
                  hasNewsletterContent={hasNewsletterContent}
                  reducedMotion={reducedMotion}
                  onAction={() => onAction()}
                />

                <div className="space-y-8 p-6 sm:space-y-10 sm:p-10 md:p-12">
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
                      {bodyHeading ? (
                        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/55">
                          {bodyHeading}
                        </p>
                      ) : null}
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
                        <h3
                          style={{ color: "#ffffff" }}
                          className="font-display text-xl font-extrabold tracking-tight text-white sm:text-2xl"
                        >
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
                              <h4
                                style={{ color: "#ffffff" }}
                                className="mt-1.5 font-display text-base font-extrabold text-white"
                              >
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
                      {closingHeading ? (
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/60">
                          {closingHeading}
                        </p>
                      ) : null}
                      <p className="text-sm leading-relaxed text-white/90 sm:text-base">
                        {campaign.closingNote ||
                          "We would love to welcome you and your loved ones at your nearest Kharis branch."}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-3">
                      {hasClosingRedirect ? (
                        <button
                          type="button"
                          onClick={() => onAction(closingRedirectUrl)}
                          className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-[8px] px-5 py-3 text-sm font-bold tracking-tight transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffde59] ${themeStyle.ctaClass}`}
                        >
                          <span>{closingCtaLabel}</span>
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={onDismiss}
                        className={`inline-flex cursor-pointer items-center justify-center rounded-[8px] border px-4 py-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffde59] ${themeStyle.secondaryBtnClass}`}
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
