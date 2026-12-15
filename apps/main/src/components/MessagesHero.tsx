/**
 * The Messages hero: the newest teaching, played where it is standing.
 *
 * THE SHAPE OF IT
 * ---------------
 * One screen, one photograph, one headline typing itself out over the top.
 * Behind the headline a muted preview of the sermon is already running,
 * drained of colour, so the hero is the message rather than a picture of
 * it. Press anywhere and the colour comes up, the sound comes on, and the
 * same frame you were already looking at becomes the player. Nothing opens,
 * nothing moves, nothing is boxed. Press again to pause.
 *
 * WHY IT IS NOT A DIALOG ANY MORE
 * -------------------------------
 * It was, for a week. #167 put the video in a <dialog> with a 64rem box, a
 * title bar, a close button and a full-screen toggle, which is a YouTube
 * page drawn on top of our hero - and it collapsed the hero to `min-height:
 * 0` to make room for it, so pressing play threw away the one screen the
 * page is built around.
 *
 * That was not vandalism, it was a mobile fix. The thing it replaced played
 * inline with `controls: 0` and `pointer-events: none`, which is fine for a
 * three-minute film and useless for a fifty-minute sermon: no scrub bar, no
 * clock, no way out but the back button. So this does not restore it. It
 * keeps the inline frame and gives it controls of its own - ours, in our
 * type, on our surface - so "plays where it is standing" and "is a proper
 * video player" are both true at once.
 *
 * THE TWO FITS
 * ------------
 * Idle and previewing, the frame COVERS the hero: scaled past the edges so
 * YouTube's own chrome is cropped away and all you see is the picture.
 * Playing, it CONTAINS instead: the whole 16:9 inside the hero, nothing
 * cropped, because you cannot watch a sermon through a letterbox. On a
 * desktop screen the two are nearly the same rectangle; on a phone held
 * upright they are not, which is the case that matters.
 *
 * WHAT THE POINTER DOES WHERE
 * ---------------------------
 * The iframe never takes the pointer - `controls: 0` means there is nothing
 * in it to press, and a live iframe would otherwise eat every click meant
 * for us. So the hero handles all of it: press the picture to toggle
 * play/pause, press the bar at the bottom to scrub, mute or go full screen.
 * Those are real buttons and they stop the press from reaching the picture
 * behind them.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Maximize, Minimize, MousePointer2, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import Image from "@/components/SiteImage";
import { ABOUT } from "@/lib/about-content";
import { youtubeWatchUrl } from "@/lib/life-videos";
import type { MessageVideo } from "@/lib/youtube";

const PREVIEW_MEDIA = "(min-width: 1280px) and (prefers-reduced-motion: no-preference)";
const PREVIEW_START = 10 * 60;

const HEADLINE_FIRST = "Teachings that";
const HEADLINE_SECOND_PREFIX = "feed your ";
const HEADLINE_LAST_WORD = "spirit.";
const HEADLINE_HOLD_AT = HEADLINE_FIRST.length + HEADLINE_SECOND_PREFIX.length;
const HEADLINE_LENGTH = HEADLINE_HOLD_AT + HEADLINE_LAST_WORD.length;
const HEADLINE_TYPE_MS = 45;

/** How long the controls stay up after the last thing you did. */
const CONTROLS_IDLE_MS = 2600;
/** Arrow keys and the skip buttons move by this much. */
const SKIP_S = 10;

type Player = {
  destroy: () => void;
  unloadModule: (name: string) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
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
 * Fast scrolling can flip the hero in and out of view within the same React
 * commit: the effect that destroys the old player instance and the effect
 * that calls play/pause/seek on it both fire in that commit, and the second
 * one can still be holding the pre-destroy `player` reference. YouTube's own
 * widget code then throws reaching into the iframe that effect A just
 * removed. The player is already gone either way, so there's nothing to
 * recover - just stop that from reaching React as an uncaught exception.
 */
function safely<T>(fn: () => T): T | undefined {
  try {
    return fn();
  } catch {
    /* player instance was torn down mid-call; ignore */
    return undefined;
  }
}

/**
 * Turn the subtitles off, properly.
 *
 * `cc_load_policy: 0` does not do it. The flag only has a documented
 * meaning in one direction - 1 forces captions ON - and a viewer whose
 * YouTube account has captions switched on gets them regardless, which is
 * what was happening here. Unloading the module is the only thing that
 * takes them away, and it has to be done again after a seek or a new load,
 * because the module comes back with the track.
 *
 * Both names on purpose: the player calls it `captions` on some videos and
 * `cc` on others, and unloading one it does not have is a no-op.
 */
function hideCaptions(player: Player) {
  safely(() => player.unloadModule("captions"));
  safely(() => player.unloadModule("cc"));
}

/** 58:21, or 1:02:48 once there is an hour on the clock. */
function clock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const whole = Math.floor(seconds);
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = whole % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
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

/** Idle, running muted behind the headline, watching it, or stopped on it. */
type Mode = "idle" | "preview" | "playing" | "paused";

export function MessagesHero({ message }: { message: MessageVideo }) {
  const hero = useRef<HTMLElement>(null);
  const playerMount = useRef<HTMLDivElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  const playToggle = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);

  const [allowPreview, setAllowPreview] = useState(false);
  const [watching, setWatching] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);
  const [player, setPlayer] = useState<Player | null>(null);
  const [hasOpenedPlayer, setHasOpenedPlayer] = useState(false);
  const [sharpPoster, setSharpPoster] = useState(true);
  const [typed, setTyped] = useState(0);
  const [typingStarted, setTypingStarted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  /** Nobody taps a mouse and nobody clicks a phone, so the cue says which. */
  const [coarsePointer, setCoarsePointer] = useState(false);
  /** Where we are and how long it runs, polled while it plays. */
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);
  /** Scrubbing holds the readout still so it does not fight the thumb. */
  const [scrubbing, setScrubbing] = useState(false);
  const [controlsUp, setControlsUp] = useState(true);

  const currentMode = useRef<Mode | null>(null);
  const title = message.title.split("|")[0]?.trim() || message.title;
  const speaker = speakerFrom(message.title);
  const cue = `${coarsePointer ? "Tap" : "Click"} to ${speaker ? `listen to ${speaker}` : "dive in"}`;
  const load = allowPreview || hasOpenedPlayer;
  const mode: Mode = watching ? (paused ? "paused" : "playing") : allowPreview ? "preview" : "idle";

  /* -- Focus ------------------------------------------------------- */

  /**
   * Focus follows a keyboard, and only a keyboard.
   *
   * Moving it on every start looks harmless and is not: the bar hides
   * itself after a few quiet seconds unless something in it has focus, so
   * parking focus on the play button means the bar sits over the sermon for
   * as long as it runs. Somebody who pressed Enter on the cue has nowhere
   * else to be and does need it; somebody who clicked the picture does not.
   * The cue holding focus is what tells the two apart.
   */
  useEffect(() => {
    if (watching) {
      if (document.activeElement === action.current) {
        playToggle.current?.focus({ preventScroll: true });
      }
    } else if (restoreFocus.current) {
      restoreFocus.current = false;
      action.current?.focus({ preventScroll: true });
    }
  }, [watching]);

  /* -- Preferences and the typed headline -------------------------- */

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

  /* -- When the preview is allowed to run -------------------------- */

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

  /* -- The one player, mounted once and kept ----------------------- */

  useEffect(() => {
    const container = playerMount.current;
    if (!load || !container) return;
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
            /* Captions off and annotations off. `controls: 0` takes away
               YouTube's furniture but not these two, and a sermon with
               auto-generated subtitles burnt across the bottom of it is
               both wrong about half the names in it and sitting exactly
               where our own bar goes. Anyone who wants subtitles has them
               on the YouTube page, which the archive below links to. */
            cc_load_policy: 0,
            iv_load_policy: 3,
            origin: window.location.origin,
          },
          events: {
            onReady: ({ target }) => {
              if (disposed) return;
              hideCaptions(target);
              setPlayer(target);
              setDuration(safely(() => target.getDuration()) ?? 0);
            },
            onStateChange: ({ data }) => {
              if (disposed) return;
              /* Again on every start: the captions module comes back with
                 each load and each seek past a buffered edge. */
              if (data === 1 && instance) hideCaptions(instance);
              if (data === 1) setVisible(true);
              if (data === 0) setVisible(false);
              /* The video ran out. Put the hero back the way it was found
                 rather than leaving a black screen and an end card. */
              if (data === 0 && currentMode.current === "playing") {
                setWatching(false);
                setPaused(false);
              }
            },
            onError: () => {
              if (!disposed) setFailed(true);
            },
          },
        });
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });

    return () => {
      disposed = true;
      instance?.destroy();
      mount.remove();
      currentMode.current = null;
      setPlayer(null);
      setVisible(false);
    };
  }, [load, message.id]);

  /* -- Driving it from the mode ------------------------------------ */

  useEffect(() => {
    if (!player || failed) return;
    const previous = currentMode.current;
    currentMode.current = mode;
    if (mode === "playing") {
      safely(() => player.unMute());
      setMuted(false);
      /* Do not move the video. The whole premise of this hero is that the
         frame you were already watching is the player, so pressing play
         turns the sound and the colour on and changes nothing else: you
         carry on from the exact second you were looking at, whether that
         came from the muted preview or from a pause.

         It used to rewind to the top on the way out of the preview, on the
         reasoning that a sermon should start at the beginning. On screen
         that read as a cut to a different scene, which is the one thing
         this frame is built not to do. Anyone who does want the beginning
         has the scrub bar and the skip-back button. */
      if (previous !== "preview" && previous !== "paused") {
        safely(() => player.seekTo(0, true));
      }
      safely(() => player.playVideo());
    } else if (mode === "paused" || mode === "idle") {
      safely(() => player.pauseVideo());
    } else {
      safely(() => player.mute());
      if (previous !== "preview") {
        const length = safely(() => player.getDuration()) ?? 0;
        safely(() => player.seekTo(length >= PREVIEW_START + 120 ? PREVIEW_START : 0, true));
      }
      safely(() => player.playVideo());
    }
  }, [failed, mode, player]);

  /* -- The clock ---------------------------------------------------- */

  useEffect(() => {
    if (!player || !watching) return;
    const tick = () => {
      if (!scrubbing) setElapsed(safely(() => player.getCurrentTime()) ?? 0);
      const length = safely(() => player.getDuration()) ?? 0;
      if (length > 0) setDuration(length);
    };
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [player, watching, scrubbing]);

  /* -- Controls come up when you do something, and go away again ---- */

  const wake = useCallback(() => {
    setControlsUp(true);
  }, []);

  useEffect(() => {
    /* Paused is a held state, not a quiet one: the bar stays up so there is
       always something on screen saying how to start it again. */
    if (!watching || paused || !controlsUp || scrubbing) return;
    const timer = window.setTimeout(() => setControlsUp(false), CONTROLS_IDLE_MS);
    return () => window.clearTimeout(timer);
  }, [watching, paused, controlsUp, scrubbing]);

  /* -- Full screen -------------------------------------------------- */

  useEffect(() => {
    const sync = () => setExpanded(document.fullscreenElement === hero.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  function toggleFullscreen() {
    const element = hero.current;
    if (!element) return;
    if (document.fullscreenElement === element) {
      void document.exitFullscreen().catch(() => undefined);
      return;
    }
    void element.requestFullscreen?.().catch(() => undefined);
  }

  /* -- The things you can do ---------------------------------------- */

  /** First press starts the real video; every one after that pauses or resumes. */
  const onHeroActivate = useCallback(() => {
    wake();
    if (!watching) {
      setHasOpenedPlayer(true);
      setWatching(true);
      setPaused(false);
      return;
    }
    setPaused((current) => !current);
  }, [watching, wake]);

  const stopWatching = useCallback(() => {
    if (document.fullscreenElement === hero.current) {
      void document.exitFullscreen().catch(() => undefined);
    }
    restoreFocus.current = true;
    setWatching(false);
    setPaused(false);
  }, []);

  const seekBy = useCallback(
    (delta: number) => {
      if (!player) return;
      const at = safely(() => player.getCurrentTime()) ?? 0;
      const length = safely(() => player.getDuration()) ?? 0;
      const next = Math.max(0, Math.min(length || at + delta, at + delta));
      safely(() => player.seekTo(next, true));
      setElapsed(next);
      wake();
    },
    [player, wake],
  );

  const toggleMuted = useCallback(() => {
    if (!player) return;
    const next = !muted;
    safely(() => (next ? player.mute() : player.unMute()));
    setMuted(next);
    wake();
  }, [muted, player, wake]);

  const onScrub = useCallback(
    (value: number, commit: boolean) => {
      setElapsed(value);
      if (!commit) {
        setScrubbing(true);
        return;
      }
      setScrubbing(false);
      if (player) safely(() => player.seekTo(value, true));
    },
    [player],
  );

  const progress = duration > 0 ? Math.min(100, (elapsed / duration) * 100) : 0;

  return (
    <section
      ref={hero}
      className="msg-hub__hero msg-hub__hero--featured"
      data-preview={visible && mode !== "idle" && !failed ? true : undefined}
      data-playing={watching || undefined}
      data-paused={watching && paused ? true : undefined}
      data-controls={watching && controlsUp ? true : undefined}
      aria-label={`Watch the latest Kharis message: ${title}`}
      onClick={(event) => {
        if (failed) return;
        const target = event.target as Element;
        /* Anything with its own job - a link, a button, the scrub bar -
           has already handled this press. */
        if (target.closest?.("a, button, input, .msg-hero-bar")) return;
        onHeroActivate();
      }}
      onPointerMove={watching ? wake : undefined}
      onKeyDown={(event) => {
        if (!watching) return;
        if (event.key === "Escape") {
          stopWatching();
          return;
        }
        /* Not while somebody is tabbed onto a button: Space and the arrows
           belong to the control they are focused on. */
        if ((event.target as Element).closest?.("button, input")) return;
        if (event.key === " " || event.key === "k") {
          event.preventDefault();
          onHeroActivate();
        }
        if (event.key === "ArrowRight") {
          event.preventDefault();
          seekBy(SKIP_S);
        }
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          seekBy(-SKIP_S);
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

      <div className="msg-featured-content">
        {watching ? (
          <h1 className="sr-only">{title}</h1>
        ) : (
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
        )}

        {failed && (
          <>
            <p className="msg-featured-description" role="status">
              The video player is unavailable. You can still watch on YouTube.
            </p>
            <div className="msg-featured-actions">
              <a
                className="msg-hero-action msg-hero-action--secondary"
                href={youtubeWatchUrl(message.id)}
                target="_blank"
                rel="noreferrer"
              >
                YouTube
              </a>
            </div>
          </>
        )}

        {!watching && !failed && (
          <div className="msg-featured-actions">
            {/* It needs its own handler. The whole hero is the target,
                but that handler steps aside for anything with a job of its
                own - a link, a button, the scrub bar - so the one control
                that says what to do was the one place pressing did
                nothing, by mouse and by keyboard alike. */}
            <button
              ref={action}
              type="button"
              className="msg-hero-cue"
              aria-label={`Watch message: ${title}`}
              onClick={onHeroActivate}
            >
              <span className="msg-hero-cue__pointer" aria-hidden="true">
                <MousePointer2 className="msg-hero-cue__arrow" strokeWidth={1.75} />
              </span>
              <span className="msg-hero-cue__text">{cue}</span>
            </button>
          </div>
        )}
      </div>

      {/* The held-still glyph. Only while paused, dead centre, so a stopped
          sermon never looks like a broken one. */}
      {watching && paused && (
        <div className="msg-hero-held" aria-hidden>
          <Play strokeWidth={1.5} />
        </div>
      )}

      {watching && (
        <div className="msg-hero-bar" data-up={controlsUp ? "true" : "false"}>
          <div className="msg-hero-bar__scrub">
            <input
              type="range"
              className="msg-hero-bar__range"
              min={0}
              max={Math.max(1, Math.floor(duration))}
              step={1}
              value={Math.floor(elapsed)}
              aria-label={`Seek through ${title}`}
              aria-valuetext={`${clock(elapsed)} of ${clock(duration)}`}
              style={{ "--played": `${progress}%` } as React.CSSProperties}
              onChange={(event) => onScrub(Number(event.target.value), false)}
              onPointerUp={(event) => onScrub(Number(event.currentTarget.value), true)}
              onKeyUp={(event) => onScrub(Number(event.currentTarget.value), true)}
              onBlur={(event) => onScrub(Number(event.currentTarget.value), true)}
            />
          </div>

          <div className="msg-hero-bar__row">
            <button
              ref={playToggle}
              type="button"
              className="msg-hero-bar__button msg-hero-bar__button--play"
              aria-label={paused ? "Play" : "Pause"}
              onClick={onHeroActivate}
            >
              {paused ? <Play strokeWidth={1.75} /> : <Pause strokeWidth={1.75} />}
            </button>

            <p className="msg-hero-bar__clock">
              <span>{clock(elapsed)}</span>
              <span aria-hidden>/</span>
              <span>{clock(duration)}</span>
            </p>

            <p className="msg-hero-bar__title">{title}</p>

            <button
              type="button"
              className="msg-hero-bar__button"
              aria-label={muted ? "Unmute" : "Mute"}
              onClick={toggleMuted}
            >
              {muted ? <VolumeX strokeWidth={1.75} /> : <Volume2 strokeWidth={1.75} />}
            </button>

            <button
              type="button"
              className="msg-hero-bar__button"
              aria-label={expanded ? "Exit full screen" : "Full screen"}
              onClick={toggleFullscreen}
            >
              {expanded ? <Minimize strokeWidth={1.75} /> : <Maximize strokeWidth={1.75} />}
            </button>

            <button
              type="button"
              className="msg-hero-bar__button"
              aria-label="Stop watching"
              onClick={stopWatching}
            >
              <X strokeWidth={1.75} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
