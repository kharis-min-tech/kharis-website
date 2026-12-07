"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize, Minimize, MousePointer2, X } from "lucide-react";
import Image from "@/components/SiteImage";
import { ABOUT } from "@/lib/about-content";
import { youtubeWatchUrl } from "@/lib/life-videos";
import type { MessageVideo } from "@/lib/youtube";
import { lockPageScroll } from "../../../../shared/lock-page-scroll";

const PREVIEW_MEDIA = "(min-width: 1280px) and (prefers-reduced-motion: no-preference)";
const PREVIEW_START = 10 * 60;

const HEADLINE_FIRST = "Teachings that";
const HEADLINE_SECOND_PREFIX = "feed your ";
const HEADLINE_LAST_WORD = "spirit.";
const HEADLINE_HOLD_AT = HEADLINE_FIRST.length + HEADLINE_SECOND_PREFIX.length;
const HEADLINE_LENGTH = HEADLINE_HOLD_AT + HEADLINE_LAST_WORD.length;
const HEADLINE_TYPE_MS = 45;

type Player = {
  destroy: () => void;
  getDuration: () => number;
  playVideo: () => void;
  mute: () => void;
  seekTo: (seconds: number, seekAhead: boolean) => void;
};

type PlayerApi = {
  Player: new (
    mount: HTMLElement,
    options: {
      videoId: string;
      playerVars: Record<string, string | number>;
      events: {
        onReady: (event: { target: Player }) => void;
        onStateChange: (event: { data: number }) => void;
        onError: () => void;
      };
    },
  ) => Player;
};

let playerApi: Promise<PlayerApi> | undefined;

function loadPlayerApi() {
  const host = window as Window & {
    YT?: PlayerApi;
    onYouTubeIframeAPIReady?: () => void;
  };
  if (host.YT?.Player) return Promise.resolve(host.YT);
  playerApi ??= new Promise((resolve, reject) => {
    const previous = host.onYouTubeIframeAPIReady;
    host.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (host.YT?.Player) resolve(host.YT);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => {
      script.remove();
      host.onYouTubeIframeAPIReady = previous;
      playerApi = undefined;
      reject(new Error("YouTube player could not load."));
    };
    document.head.append(script);
  });
  return playerApi;
}

/**
 * Who preached it, from the "Title | Speaker | Scripture" convention the
 * channel titles follow. Null when the second segment is plainly not a
 * person, so the cue never reads out a chapter of the Bible.
 */
function speakerFrom(title: string): string | null {
  const raw = title.split("|")[1]?.trim();
  if (!raw || /[0-9:]/.test(raw) || raw.split(/\s+/).length > 4) return null;
  const pastor = ABOUT.leadership.pastors.find(
    (p) => p.name.replace(/^pastor\s+/i, "").toLowerCase() === raw.toLowerCase(),
  );
  if (!pastor) return raw;
  return `Pastor ${pastor.name.replace(/^pastor\s+/i, "").split(/\s+/)[0]}`;
}

export function MessagesHero({ message }: { message: MessageVideo }) {
  const hero = useRef<HTMLElement>(null);
  const playerMount = useRef<HTMLDivElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  const closePlayer = useRef<HTMLButtonElement>(null);
  const playerDialog = useRef<HTMLDialogElement>(null);
  const fullscreenButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const [allowPreview, setAllowPreview] = useState(false);
  const [watching, setWatching] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [visible, setVisible] = useState(false);
  const [sharpPoster, setSharpPoster] = useState(true);
  const [typed, setTyped] = useState(0);
  const [typingStarted, setTypingStarted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  /** Nobody taps a mouse and nobody clicks a phone, so the cue says which. */
  const [coarsePointer, setCoarsePointer] = useState(false);
  const title = message.title.split("|")[0]?.trim() || message.title;
  const speaker = speakerFrom(message.title);
  const cue = `${coarsePointer ? "Tap" : "Click"} to ${speaker ? `listen to ${speaker}` : "dive in"}`;
  const previewing = allowPreview && !watching;

  useEffect(() => {
    if (watching) {
      closePlayer.current?.focus({ preventScroll: true });
    } else if (restoreFocus.current) {
      restoreFocus.current = false;
      action.current?.focus({ preventScroll: true });
    }
  }, [watching]);

  useEffect(() => {
    if (!expanded) return;
    return lockPageScroll();
  }, [expanded]);

  useEffect(() => {
    const syncFullscreen = () => {
      const dialog = playerDialog.current;
      setExpanded(
        dialog !== null && (document.fullscreenElement === dialog || dialog.matches(":modal")),
      );
    };
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(motionQuery.matches);
    syncMotion();
    motionQuery.addEventListener("change", syncMotion);
    const pointerQuery = window.matchMedia("(pointer: coarse)");
    const syncPointer = () => setCoarsePointer(pointerQuery.matches);
    syncPointer();
    pointerQuery.addEventListener("change", syncPointer);
    const startTimer = window.setTimeout(() => setTypingStarted(true), 100);
    return () => {
      motionQuery.removeEventListener("change", syncMotion);
      pointerQuery.removeEventListener("change", syncPointer);
      window.clearTimeout(startTimer);
    };
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setTyped(HEADLINE_LENGTH);
      return;
    }
    if (!typingStarted || typed >= HEADLINE_LENGTH) return;
    const timer = window.setTimeout(
      () => setTyped((current) => Math.min(HEADLINE_LENGTH, current + 1)),
      HEADLINE_TYPE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [reducedMotion, typed, typingStarted]);

  const firstLine = HEADLINE_FIRST.slice(0, Math.min(typed, HEADLINE_FIRST.length));
  const secondTyped = Math.max(0, typed - HEADLINE_FIRST.length);
  const secondLine = `${HEADLINE_SECOND_PREFIX}${HEADLINE_LAST_WORD}`.slice(0, secondTyped);
  const typingFirstLine = !reducedMotion && typed < HEADLINE_FIRST.length;
  const typingSecondLine =
    !reducedMotion && typed >= HEADLINE_FIRST.length && typed < HEADLINE_LENGTH;

  useEffect(() => {
    const element = hero.current;
    if (!element) return;
    const media = window.matchMedia(PREVIEW_MEDIA);
    let inView = false;
    const sync = () => setAllowPreview(media.matches && inView);
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.intersectionRatio >= 0.35;
        sync();
      },
      { threshold: 0.35 },
    );
    observer.observe(element);
    media.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    const container = playerMount.current;
    if (!previewing || !container) return;
    let disposed = false;
    let instance: Player | undefined;
    const mount = document.createElement("div");
    container.append(mount);
    loadPlayerApi()
      .then(({ Player }) => {
        if (disposed) return;
        instance = new Player(mount, {
          videoId: message.id,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: ({ target }) => {
              if (disposed) return;
              target.mute();
              const duration = target.getDuration();
              if (duration >= PREVIEW_START + 120) target.seekTo(PREVIEW_START, true);
              target.playVideo();
            },
            onStateChange: ({ data }) => {
              if (disposed) return;
              if (data === 1) setVisible(true);
              if (data === 0) setVisible(false);
            },
            onError: () => {
              if (!disposed) setVisible(false);
            },
          },
        });
      })
      .catch(() => {
        if (!disposed) setVisible(false);
      });

    return () => {
      disposed = true;
      instance?.destroy();
      mount.remove();
      setVisible(false);
    };
  }, [previewing, message.id]);

  function expandInPage(dialog: HTMLDialogElement) {
    if (!dialog.isConnected) return;
    // The same iframe enters the top layer so playback can continue.
    dialog.removeAttribute("open");
    dialog.showModal();
    setExpanded(true);
    fullscreenButton.current?.focus();
  }

  function exitExpanded() {
    const dialog = playerDialog.current;
    if (!dialog) return;
    if (document.fullscreenElement === dialog) {
      void document.exitFullscreen();
      return;
    }
    dialog.close();
    dialog.show();
    setExpanded(false);
    fullscreenButton.current?.focus();
  }

  function toggleFullscreen() {
    const dialog = playerDialog.current;
    if (!dialog) return;
    if (expanded) {
      exitExpanded();
      return;
    }
    if (document.fullscreenEnabled && dialog.requestFullscreen) {
      void dialog.requestFullscreen().catch(() => expandInPage(dialog));
    } else {
      expandInPage(dialog);
    }
  }

  function stopWatching() {
    setExpanded(false);
    restoreFocus.current = true;
    setWatching(false);
  }

  return (
    <section
      ref={hero}
      className="msg-hub__hero msg-hub__hero--featured"
      data-preview={visible && previewing ? true : undefined}
      data-playing={watching || undefined}
      aria-label={`Watch the latest Kharis message: ${title}`}
      onClick={(event) => {
        if (watching || (event.target as Element).closest?.("a")) return;
        setWatching(true);
      }}
      onKeyDown={(event) => {
        if (watching && !expanded && event.key === "Escape") {
          stopWatching();
        }
      }}
    >
      <div className="msg-hero-media">
        <Image
          src={
            sharpPoster
              ? `https://i.ytimg.com/vi/${encodeURIComponent(message.id)}/maxresdefault.jpg`
              : message.thumbnail
          }
          alt=""
          fill
          preload
          sizes="100vw"
          className="msg-hero-poster"
          onError={() => setSharpPoster(false)}
        />
        <div className="msg-hero-preview" aria-hidden inert>
          <div className="msg-hero-preview__frame" ref={playerMount} />
        </div>
        <div className="msg-hub__veil" aria-hidden />
      </div>

      {watching ? (
        <dialog
          className="msg-hero-player"
          ref={playerDialog}
          open
          aria-label="Message video player"
          onCancel={(event) => {
            event.preventDefault();
            exitExpanded();
          }}
        >
          <div className="msg-hero-player__box">
            <div className="msg-hero-player__bar">
              <h1 className="msg-hero-player__title">{title}</h1>
              <button
                ref={closePlayer}
                type="button"
                className="msg-hero-player__close"
                aria-label="Close video"
                onClick={stopWatching}
              >
                <X aria-hidden />
              </button>
            </div>
            <div className="msg-hero-player__frame">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(message.id)}?autoplay=1&playsinline=1&fs=1&rel=0`}
                title={title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
              />
            </div>
            <div className="msg-hero-player__actions">
              <button
                ref={fullscreenButton}
                type="button"
                className="msg-hero-player__fullscreen"
                onClick={toggleFullscreen}
              >
                {expanded ? <Minimize size={16} aria-hidden /> : <Maximize size={16} aria-hidden />}
                {expanded ? "Exit full screen" : "Full screen"}
              </button>
              <a
                className="msg-hero-player__external"
                href={youtubeWatchUrl(message.id)}
                target="_blank"
                rel="noreferrer"
              >
                Watch on YouTube
              </a>
            </div>
          </div>
        </dialog>
      ) : (
        <div className="msg-featured-content">
          <h1 className="msg-hub__title" aria-label="Teachings that feed your spirit.">
            <span className="msg-hub__title-line" aria-hidden="true">
              {firstLine}
              {typingFirstLine && <span className="msg-hub__typing-caret" />}
            </span>
            <span className="msg-hub__title-line" aria-hidden="true">
              {secondLine}
              {typingSecondLine && <span className="msg-hub__typing-caret" />}
            </span>
          </h1>
          <div className="msg-featured-actions">
            <button
              ref={action}
              type="button"
              className="msg-hero-cue"
              aria-label={`Watch message: ${title}`}
            >
              <span className="msg-hero-cue__pointer" aria-hidden="true">
                <MousePointer2 className="msg-hero-cue__arrow" strokeWidth={1.75} />
              </span>
              <span className="msg-hero-cue__text">{cue}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
