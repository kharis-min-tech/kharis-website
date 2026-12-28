"use client";

/**
 * THE WORD WALL — the way into the Life page.
 *
 * From a reference the client sent: a travel poster where "JAPAN" is set
 * huge and every letter is cut out of a different photograph, each
 * photograph continuing below its letter as a vertical strip. Dense in
 * content, calm in structure, which is the tension this brief keeps
 * circling: "engaging, not too much, clean and interactive".
 *
 * WHAT MAKES IT A JOURNEY RATHER THAN A POSTER
 * --------------------------------------------
 * The poster is still. This is a rail, and the word does not move with it.
 * There are far more photographs than there are letters, so the strips
 * travel sideways while the letters stay where they are, and each letter
 * fills with whichever photograph is passing behind it at that moment.
 * Travel far enough and you have seen the whole church through the same
 * four letters, which is the argument the page is making: it is all one
 * life, and the word is the only fixed thing in it.
 *
 * Drag it, swipe it sideways, or arrow it. It drifts on its own until you
 * point at a photograph, because a still picture does not tell you it can be
 * moved.
 * On a touch screen a sideways swipe carries it and it glides on a little
 * after the finger lifts; an up or down swipe is left to the page, which
 * has the list underneath.
 *
 * WHAT IS CLICKABLE
 * -----------------
 * Every part of a photograph you can see: its foot below the paper, and
 * the piece of it showing through a letter. The blank page the word is
 * cut from takes no clicks: pressing a piece of empty paper used to open
 * a photograph you could not see. A click above the foot is checked
 * against the shapes of the letters themselves (see `throughLetter`), so
 * the counter of an A or the gap beside a K is paper, as it looks. A drag
 * that starts on the paper still turns the wall, because the paper does
 * not swallow the gesture either.
 *
 * EVERY SCREEN. On a laptop the paper covers the top 58% of the wall, as
 * the poster does. A word as wide as a phone is only a few centimetres
 * tall, so on a screen taller than it is wide that much paper would be a
 * blank page with the word at the foot of it: there the paper comes down
 * only as far as the word needs, and the strips narrow so more than one
 * photograph is in view at a time (see `fit`).
 */

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { setHeaderOverlay } from "@/lib/header-overlay";
import { cdnImage } from "@/lib/image-cdn";
import type { GalleryWork } from "@/lib/life-gallery";
import { getSiteTheme, subscribeSiteTheme } from "@/lib/theme";
import { useMediaQuery } from "@/lib/use-media-query";
import "./word-wall.css";

export type WordWallProps = {
  /** Every photograph the church has, not a featured subset. */
  works: GalleryWork[];
  /** Opens the activity's own sheet. */
  onOpen: (slug: string) => void;
  /** Scenery, not a control, while that sheet is over the top. */
  paused?: boolean;
  reducedMotion: boolean;
};

type Strip = {
  src: string;
  big: string;
  alt: string;
  title: string;
  caption: string;
  slug: string;
};

/** The photograph that is forward, and the column it came out of. */
type Opened = {
  strip: Strip;
  /** The full-height column, which is what flies. */
  from: HTMLElement;
  /** Its foot, which is what focus goes back to. */
  focus: HTMLElement;
  at: { x: number; y: number };
};

/* Wide enough that a letter stem usually sits on one photograph rather
   than spanning a seam, which is what broke the letters up when the
   strips were half this wide. */
const STRIP_W = 320;
/* Narrower on a phone, so two and a half photographs are in view rather
   than one and a sliver: a letter there is about as wide as a finger. */
const STRIP_SHARE = 0.42;
const STRIP_MIN = 150;
/* The word. Six letters wide, so the whole page is spanned by it and a
   stem usually stands on one photograph rather than across a seam. */
const WORD = "KHARIS";
/* The gap between photographs, in the ground's own colour. Enough to
   read as separate pictures pinned up next to each other rather than one
   printed sheet; not so much that a letter is cut into pieces by the
   lines running through it. */
const SEAM = 8;
/* How long it takes to walk into the photograph, and to come back out.
   Shorter than it was: under a camera the same time covers far more
   apparent ground, so the old duration started to feel like waiting. */
const OPEN_MS = 880;
const SHUT_MS = 540;
/* THE CAMERA.
   Every distance in the open transition is a travel along z under this
   perspective, never a scale. A scaled plane magnifies uniformly about
   one point and reads as a zoom; a plane travelling towards a camera
   diverges at its edges and passes around you. That difference is the
   whole effect, and it is the one thing this transition is made of.
   Must stay well clear of every z below: a plane that reaches the camera
   is infinitely large. */
const PERSPECTIVE = 1100;
/** The z at which a plane looks `s` times its resting size. */
const zFor = (s: number) => PERSPECTIVE * (1 - 1 / s);
/* How far past you the wall and the paper travel. The paper is printed
   over the photographs, so it is nearer: it clears your face first and
   you are briefly among the photographs with nothing on top of them. */
const WALL_Z = zFor(3.1);
const PAPER_Z = zFor(6);
/* The chosen photograph overshoots its resting size, so for about a
   third of a second it is larger than the screen can hold. */
const THROUGH_Z = zFor(1.26);
/* Where in the flight the photograph has grown back over the whole
   column it came out of. Until then the wall keeps its own copy, and
   after it the wall is moving too fast to read. Also the offset at which
   the aperture finishes opening, which is the same event. */
const COVER = 0.22;
/* Arriving. */
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
/* The room leaving. Accelerates the whole way: it never slows down on
   the approach, it simply passes. Not a harder ease-in than this: the
   planes have to be visibly moving inside the first tenth of a second,
   or the click reads as having done nothing. */
const ACCEL = "cubic-bezier(0.4, 0, 0.85, 0.4)";
/* The photograph leaving. It is the thing you touched, so it answers at
   once and gathers speed after, rather than waiting for the room. */
const DEPART = "cubic-bezier(0.22, 0.61, 0.36, 1)";
const DRIFT_PX_PER_S = 20;
/* How long the drift takes to ease away under a pointer and to pick up
   again after it, as a time constant. */
const DRIFT_SETTLE_MS = 420;
/* THE ARRIVAL. How many strips from the left fade up into place, which is
   more than any screen shows, and the longest the wall waits for their
   photographs before starting anyway. */
const RISERS = 12;
const ARRIVE_WAIT_MS = 1400;
/* The order they come up in, in steps. Not left to right: a wipe reads as
   a loading bar, and this reads as people coming in. */
const RISE_ORDER = [1, 4, 0, 3, 6, 2, 5, 8, 4, 7, 9, 6];
/* Share of the height the paper covers on a laptop. Written to the wall as
   --sheet by `fit`, which brings it down on a tall screen. */
const SHEET = 0.58;
/* How far a touch swipe keeps gliding: the share of its speed kept every
   sixteen milliseconds once the finger has lifted. */
const GLIDE = 0.94;
/* How far into the flight the activity's sheet is asked for: late enough
   that the photograph has nearly landed, early enough that the sheet's own
   entrance overlaps the end of the flight rather than following it. */
const HANDOVER = 0.78;

export function WordWall({ works, onOpen, paused, reducedMotion }: WordWallProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [stripW, setStripW] = useState(STRIP_W);
  const pitch = stripW + SEAM;
  /* A finger rather than a mouse, for the wording of the hint. */
  const touch = useMediaQuery("(pointer: coarse)");
  const railRef = useRef<HTMLDivElement>(null);
  const offset = useRef(0);
  const [arrived, setArrived] = useState(false);
  const [peek, setPeek] = useState<Strip | null>(null);
  const [opened, setOpened] = useState<Opened | null>(null);
  const [shut, setShut] = useState(false);
  const frameRef = useRef<HTMLElement>(null);
  const wallRef = useRef<HTMLDivElement>(null);
  const apertureRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const [moved, setMoved] = useState(false);
  /* Both halves of the instruction have been given and acted on. */
  const [taught, setTaught] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const sheetRef = useRef<SVGSVGElement>(null);

  /* Is this point on the screen a hole in the paper - inside a letter,
     where the photograph behind shows - or the paper itself?

     The word is an SVG mask, and a mask takes no part in hit testing, so
     the browser cannot answer this. The letters are drawn once into a
     canvas at the exact positions the SVG put them, and the point is
     looked up there. Redrawn only when the sheet or the word's size
     changes, which is on a resize or when the webfont lands. */
  const letters = useRef<{ key: string; ctx: CanvasRenderingContext2D } | null>(null);
  const throughLetter = useCallback((x: number, y: number) => {
    const sheet = sheetRef.current;
    const cut = cutRef.current;
    if (!sheet || !cut) return false;
    const box = sheet.getBoundingClientRect();
    if (x < box.left || x >= box.right || y < box.top || y >= box.bottom) return false;
    const width = sheet.clientWidth;
    const height = sheet.clientHeight;
    if (!width || !height) return false;
    const style = getComputedStyle(cut);
    const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const key = `${width}x${height} ${font}`;
    if (letters.current?.key !== key) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return false;
      ctx.font = font;
      ctx.textBaseline = "alphabetic";
      const text = cut.textContent ?? "";
      for (let i = 0; i < cut.getNumberOfChars(); i++) {
        const at = cut.getStartPositionOfChar(i);
        ctx.fillText(text[i] ?? "", at.x, at.y);
      }
      letters.current = { key, ctx };
    }
    const ux = Math.floor(((x - box.left) * width) / box.width);
    const uy = Math.floor(((y - box.top) * height) / box.height);
    return letters.current.ctx.getImageData(ux, uy, 1, 1).data[3] > 127;
  }, []);
  /* One mask per mounted wall, so two on a page cannot collide. */
  const maskId = useId();

  /* Every photograph each activity has, interleaved so neighbouring strips
     are different activities rather than eight of the same evening. */
  const strips = useMemo<Strip[]>(() => {
    const out: Strip[] = [];
    const per = works.map((w) => [
      w.activity.image,
      ...(w.activity.gallery ?? []).map((g) => g.src),
    ]);
    const deepest = per.reduce((m, l) => Math.max(m, l.length), 0);
    for (let round = 0; round < deepest; round += 1) {
      works.forEach((work, i) => {
        const src = per[i][round];
        if (!src) return;
        const fromGallery = (work.activity.gallery ?? []).find((g) => g.src === src);
        out.push({
          /* ONE SHAPE FOR BOTH FILES, and it is the shape of the frame
             the photograph opens into, not of the strip.

             The two are cross faded while the photograph is in flight,
             so anything but the same crop slides the picture sideways
             halfway through. Taking the frame's shape rather than the
             strip's also means the opened photograph is the whole
             photograph: cropped to the strip instead, it cut both faces
             out of it. The strip shows a tall slice of the same file,
             which is what a strip is. 1240 is exactly twice 620, so the
             two are the same picture to the pixel. */
          src: cdnImage(src, { width: 620, height: 824, fit: "cover" }),
          big: cdnImage(src, { width: 1240, height: 1648, fit: "cover" }),
          alt: fromGallery?.alt ?? work.activity.alt,
          title: work.activity.title,
          caption: work.caption,
          slug: work.activity.slug,
        });
      });
    }
    return out;
  }, [works]);

  const span = strips.length * pitch;

  const place = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    rail.style.transform = `translate3d(${-offset.current}px, 0, 0)`;
  }, []);

  /* The photographs come up once the ones on screen are ready to be seen,
     so it is pictures that appear and not empty strips. */
  useEffect(() => {
    if (arrived) return;
    const rail = railRef.current;
    if (!rail || reducedMotion) {
      setArrived(true);
      return;
    }
    let live = true;
    const arrive = () => {
      if (live) setArrived(true);
    };
    const inView = [...rail.querySelectorAll<HTMLImageElement>("[data-riser] img")].filter(
      (img) => {
        const column = img.parentElement?.getBoundingClientRect();
        return column && column.left < window.innerWidth && column.right > 0;
      },
    );
    void Promise.allSettled(inView.map((img) => img.decode())).then(arrive);
    const wait = window.setTimeout(arrive, ARRIVE_WAIT_MS);
    return () => {
      live = false;
      window.clearTimeout(wait);
    };
  }, [arrived, reducedMotion]);

  /* THE PHOTOGRAPHS MOVE TOO. Each has a slow camera move of its own, in
     word-wall.css. Only the ones on screen are given it: every moving
     picture is a layer the phone has to hold, and there are hundreds. */
  useEffect(() => {
    const wall = wallRef.current;
    if (!wall || reducedMotion) return;
    const near = new IntersectionObserver(
      (entries) => {
        /* A flight pushes the room about; nobody has come or gone. */
        if (openRef.current) return;
        entries.forEach((entry) => {
          entry.target.toggleAttribute("data-live", entry.isIntersecting);
        });
      },
      { root: wall, rootMargin: "0px 60px" },
    );
    wall.querySelectorAll(".word-wall__strip").forEach((strip) => near.observe(strip));
    return () => near.disconnect();
  }, [reducedMotion, strips]);

  useEffect(() => {
    if (reducedMotion || !span) return;
    const host = hostRef.current;
    if (!host) return;
    let raf = 0;
    let last = 0;
    let drift = 0;
    let onScreen = true;
    /* It stops for somebody looking at a photograph, not for a pointer
       resting anywhere on the page: the wall is the whole screen, so on a
       laptop that was all the time and the wall never moved at all. A
       finger or a keyboard on it holds it too. */
    let touching = false;
    /* A touch screen leaves :hover behind on the last thing tapped. */
    const pointing = window.matchMedia("(hover: hover)").matches
      ? ".word-wall__grab:hover, .word-wall__grab:focus-visible, .word-wall__strip[data-over]"
      : ".word-wall__grab:focus-visible";
    /* Asked again only when a pointer or the focus has moved, not on every
       frame: the answer costs a style pass. */
    let looking = false;
    let stale = true;
    const look = () => {
      stale = true;
    };
    const lookEvents = ["pointermove", "pointerleave", "focusin", "focusout"] as const;
    lookEvents.forEach((name) => host.addEventListener(name, look));
    const press = () => {
      touching = true;
    };
    const lift = () => {
      touching = false;
    };
    host.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", lift);
    window.addEventListener("pointercancel", lift);
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
    });
    seen.observe(host);
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      const dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      if (!dt || opened || !onScreen || document.hidden) return;
      if (stale) {
        looking = host.querySelector(pointing) !== null;
        stale = false;
      }
      /* Under a finger it lets go at once, or the two pull against each other. */
      if (touching) drift = 0;
      const pace = touching || looking ? 0 : DRIFT_PX_PER_S;
      drift += (pace - drift) * (1 - Math.exp(-dt / DRIFT_SETTLE_MS));
      if (drift < 0.2) return;
      offset.current = (offset.current + (drift * dt) / 1000) % span;
      place();
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
      lookEvents.forEach((name) => host.removeEventListener(name, look));
      host.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", lift);
      window.removeEventListener("pointercancel", lift);
    };
  }, [opened, place, reducedMotion, span]);

  /* The word spans the page whatever it says. Letter widths vary too much
     to guess from the character count (KHARIS is half again as wide as
     LIFE at the same size), so measure the glyphs and solve for the size:
     as wide as the page allows, unless that would push the caps out
     through the top of the sheet they are cut from. */
  const cutRef = useRef<SVGTextElement>(null);
  useLayoutEffect(() => {
    const host = hostRef.current;
    const cut = cutRef.current;
    if (!host || !cut) return;
    const fit = () => {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      /* Measured as it stands, rather than by setting a reference size and
         reading the glyphs back in the same breath. That reads stale on a
         page where nothing is moving: this text lives inside an SVG <defs>,
         and with no animation running to dirty the subtree Chromium hands
         back the length from before the write. Under a motion preference
         the wall holds still, so that was every frame, and KHARIS came out
         at six hundred points and ran off both edges. The size and the
         length read here always belong to each other, stale or not, so the
         ratio between them is right either way. */
      const now = parseFloat(getComputedStyle(cut).fontSize);
      const at = cut.getComputedTextLength();
      if (!now || !at) return;
      const byWidth = ((width * 0.94) / at) * now;
      /* The top of the paper is not free: the header is over it, and from
         700px to 980px the Gallery/List switch hangs under the header too.
         The caps start below both. On a phone the switch is at the foot. */
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const clear = (width >= 700 && width <= 980 ? 10 : width < 700 ? 6.25 : 5) * rem;
      /* On a screen taller than it is wide the word cannot fill 58% of it,
         so the paper comes down only to the foot of the word. */
      const sheet =
        width < height ? Math.min(height * SHEET, clear + 0.72 * byWidth * 1.04) : height * SHEET;
      /* 0.72em is the cap height; leave a tenth of the sheet above it. */
      const byHeight = Math.min((sheet * 0.9) / 0.72, (sheet - clear) / 0.72);
      cut.style.fontSize = `${Math.max(0, Math.min(byWidth, byHeight))}px`;
      host.style.setProperty("--sheet", `${sheet}px`);
      setStripW(width < 700 ? Math.max(STRIP_MIN, Math.round(width * STRIP_SHARE)) : STRIP_W);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(host);
    /* The glyphs change width when the webfont lands. */
    void document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, []);

  /* The wall runs under the fixed header. In the dark theme the paper is
     near black, so the header goes clear with light text over it; in the
     light theme the paper is white and light text would vanish, so the
     header keeps its ordinary solid treatment. */
  const theme = useSyncExternalStore(subscribeSiteTheme, getSiteTheme, () => "light" as const);
  useEffect(() => {
    setHeaderOverlay("life-wall", theme === "dark" ? "clear" : null);
    return () => setHeaderOverlay("life-wall", null);
  }, [theme]);

  const travel = useCallback(
    (dx: number) => {
      if (!span) return;
      offset.current = (((offset.current + dx) % span) + span) % span;
      place();
      setMoved(true);
    },
    [place, span],
  );

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let from: number | null = null;
    let dragged = false;
    let finger = false;
    /* Pixels per millisecond, smoothed over the last few moves. */
    let speed = 0;
    let at = 0;
    let glide = 0;
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || openRef.current) return;
      cancelAnimationFrame(glide);
      from = e.clientX;
      finger = e.pointerType !== "mouse";
      dragged = false;
      speed = 0;
      at = e.timeStamp;
    };
    const move = (e: PointerEvent) => {
      if (from === null) return;
      const dx = from - e.clientX;
      if (Math.abs(dx) > 2) dragged = true;
      const dt = e.timeStamp - at;
      if (dt > 0) speed = speed * 0.6 + (dx / dt) * 0.4;
      at = e.timeStamp;
      travel(dx);
      from = e.clientX;
    };
    const up = (e: PointerEvent) => {
      const swiped = from !== null && finger && dragged;
      from = null;
      /* A drag that moved is not a click on a photograph. */
      if (dragged) host.dataset.dragged = "true";
      else delete host.dataset.dragged;
      /* A swipe carries on a little after the finger lifts, as everything
         else under a finger does. Not with a mouse, where the wall stops
         where it is let go, and not under a motion preference. A pause
         before lifting is a stop, not a throw. */
      if (!swiped || reducedMotion || e.type === "pointercancel") return;
      if (e.timeStamp - at > 80) return;
      /* By the clock rather than by the frame, so a screen that draws twice
         as often does not glide twice as fast. */
      let v = speed;
      let then = performance.now();
      const coast = (now: number) => {
        const dt = Math.min(Math.max(now - then, 0), 50);
        then = now;
        v *= Math.pow(GLIDE, dt / 16);
        if (Math.abs(v) < 0.02 || openRef.current) return;
        travel(v * dt);
        glide = requestAnimationFrame(coast);
      };
      glide = requestAnimationFrame(coast);
    };
    /* Only a sideways scroll moves the wall: a two-finger swipe on a
       trackpad, a tilted wheel, or Shift with a mouse wheel, which the
       browser hands over as sideways. Scrolling down scrolls the page, as
       it does everywhere else, instead of sending the wall sideways. */
    const wheel = (e: WheelEvent) => {
      if (openRef.current) return;
      if (!e.deltaX || Math.abs(e.deltaX) < Math.abs(e.deltaY)) return;
      e.preventDefault();
      travel(e.deltaX);
    };
    host.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    /* The page took the gesture over as a scroll up or down. */
    window.addEventListener("pointercancel", up);
    host.addEventListener("wheel", wheel, { passive: false });
    return () => {
      cancelAnimationFrame(glide);
      host.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      host.removeEventListener("wheel", wheel);
    };
  }, [reducedMotion, travel]);

  /* The wall must not travel under a photograph that is forward, and the
     flight has to read the strip's live position, so the open state is
     mirrored into a ref the pointer handlers can see without re-binding. */
  const openRef = useRef(false);
  openRef.current = opened !== null;

  /* Walking into the photograph.

     Three planes move, all on one duration so they can never drift apart,
     and all along z under a real camera rather than by scale:

       the paper   nearest, so it tears past your face first and leaves you
                   among the photographs with nothing printed over them;
       the wall    behind it, diverging around you and gone;
       the picture out of the depth of the wall, past its resting size,
                   then settling back into it.

     The camera axis for the room runs through the exact pixel you
     clicked, so the wall parts around that point and not around the
     middle of the screen. Everything near the camera is blurred while it
     passes, because everything near a camera is. The way back is this
     same path reversed, re-measured, because the wall has drifted. */
  const fly = useCallback(
    (column: HTMLElement, at: { x: number; y: number }, back: boolean) => {
      /* Nothing travels under reduced motion: the photograph is simply
         there, and the wall stays where it is. */
      if (reducedMotion) return;
      const frame = frameRef.current;
      const wall = wallRef.current;
      const paper = paperRef.current;
      const room = roomRef.current;
      if (!frame) return;
      const from = column.getBoundingClientRect();
      /* Where the photograph's own camera move had got to. It is held there
         while the photograph is forward, and the flight leaves from it. */
      const shot = column.querySelector("img");
      const pose = new DOMMatrix(shot ? getComputedStyle(shot).transform : "none");
      const to = frame.getBoundingClientRect();
      if (!to.width || !to.height) return;

      const ms = back ? SHUT_MS : OPEN_MS;
      const timing: KeyframeAnimationOptions = {
        duration: ms,
        fill: "both",
        direction: back ? "reverse" : "normal",
      };

      /* Where the photograph starts: deep inside the wall, at the depth
         that makes it exactly as wide as the strip it came out of. */
      const z0 = Math.min(zFor(from.width / to.width), PERSPECTIVE * 0.8);
      /* A plane at depth z is already magnified by the camera, so an
         offset written on it lands on screen multiplied by this. */
      const m = PERSPECTIVE / (PERSPECTIVE - z0);

      /* Point the camera at the photograph rather than at the middle of
         the screen. A perspective magnifies about its origin, so with the
         origin anywhere else every offset below would land short of the
         strip by the distance between the two: on a wide screen the
         picture sits left of centre with its words beside it, and the
         flight started half a strip adrift. */
      const shell = shellRef.current;
      if (shell) {
        shell.style.perspectiveOrigin = `${to.left + to.width / 2}px ${to.top + to.height / 2}px`;
      }
      const dx = (from.left + from.width / 2 - (to.left + to.width / 2)) / m;
      /* The strip's own middle, not the pointer: the photograph has to
         start exactly where it already is. The pointer decides where the
         room parts, which is a different thing and set further down. */
      const dy = (from.top + from.height / 2 - (to.top + to.height / 2)) / m;

      /* THE APERTURE.

         A strip is the full height of the page and narrow; the frame it
         lands in is a 3:4 picture. One camera cannot reconcile two
         shapes, and for a while this started the flight as a 3:4 card
         that had never been on the wall, which is the card-being-dealt
         read all over again.

         So the shape is not carried by the camera. The photograph is held
         in an aperture tall enough to be the whole strip at the starting
         depth, and the aperture closes to the frame as you travel. The
         file inside it never changes shape: it is scaled by exactly the
         difference between covering the tall opening and covering the
         finished one, so the pixels under the opening are continuous the
         whole way. At the first frame the flight is the strip, exactly. */
      const aperture = apertureRef.current;
      if (aperture) {
        const tall = from.height / m;
        const shut = Math.max(0, (tall - to.height) / 2);
        /* The step between the two crops, from geometry alone. It is
           exact only because both files are cut to the frame's shape, so
           the photograph fills the frame with nothing to spare and the
           strip is the same picture scaled up and cropped at the sides.
           Measuring the file instead would read naturalWidth 0: the
           image is created in this same commit and has not decoded. */
        const grow = to.height ? tall / to.height : 1;

        /* Most of a strip is under the paper, and only its foot is on
           show. So the flight starts as the foot and nothing more, which
           makes its first frame identical to the page you clicked; the
           rest comes out from under the paper as the paper leaves, and
           only then does the picture frame itself. */
        const sheet = paperRef.current?.firstElementChild?.getBoundingClientRect();
        const veil = sheet ? Math.max(0, Math.min(from.height, sheet.bottom - from.top)) / m : 0;

        aperture.style.height = `${tall}px`;
        aperture.style.top = `${-shut}px`;
        aperture.getAnimations().forEach((a) => a.cancel());
        aperture.animate(
          [
            { clipPath: `inset(${veil}px 0px 0px 0px)`, easing: DEPART },
            {
              clipPath: `inset(${veil * 0.35}px 0px ${shut * 0.1}px 0px)`,
              offset: 0.12,
              easing: ACCEL,
            },
            { clipPath: `inset(0px 0px ${shut * 0.2}px 0px)`, offset: COVER, easing: ACCEL },
            { clipPath: `inset(${shut}px 0px ${shut}px 0px)`, offset: 0.56, easing: EASE },
            { clipPath: `inset(${shut}px 0px ${shut}px 0px)` },
          ],
          timing,
        );

        /* The photograph itself keeps the frame's size and is blown up
           to fill the tall opening, rather than being laid into the
           opening and squeezed: that way the slice on show at the first
           frame is the strip's slice, to the pixel. */
        aperture.querySelectorAll("img").forEach((img) => {
          img.style.height = `${to.height}px`;
          img.style.top = `${shut}px`;
          img.getAnimations().forEach((a) => a.cancel());
          img.animate(
            [
              {
                transform: `translateY(${pose.f / m}px) scale(${grow * pose.d})`,
                easing: DEPART,
              },
              {
                transform: `translateY(${(pose.f / m) * 0.86}px) scale(${1 + (grow * pose.d - 1) * 0.86})`,
                offset: 0.12,
                easing: ACCEL,
              },
              { transform: "translateY(0px) scale(1)", offset: 0.56, easing: EASE },
              { transform: "translateY(0px) scale(1)" },
            ],
            timing,
          );
        });
      }

      /* The photograph's own travel: out of the depth of the wall, past
         the size it will rest at, then back into it. */
      frame.getAnimations().forEach((a) => a.cancel());
      frame.animate(
        [
          /* Sharp, because at this instant it is still the wall: the
             first frame of the flight has to be the page you clicked. */
          {
            transform: `translate3d(${dx}px, ${dy}px, ${z0}px)`,
            filter: "blur(0px)",
            easing: DEPART,
          },
          /* Off the wall at once, then gathering speed. The softness is
             the speed, so it arrives with the movement and is gone by
             the time the picture is. */
          {
            transform: `translate3d(${dx * 0.82}px, ${dy * 0.82}px, ${z0 * 0.78}px)`,
            filter: "blur(3.5px)",
            offset: 0.12,
            easing: ACCEL,
          },
          {
            transform: `translate3d(${dx * 0.1}px, ${dy * 0.1}px, ${THROUGH_Z}px)`,
            filter: "blur(0px)",
            offset: 0.56,
            easing: EASE,
          },
          { transform: "translate3d(0px, 0px, 0px)", filter: "blur(0px)" },
        ],
        timing,
      );

      if (!room || !wall || !paper) return;
      /* The camera looks through the pixel you clicked. */
      const box = room.getBoundingClientRect();
      room.style.perspectiveOrigin = `${at.x - box.left}px ${at.y - box.top}px`;

      [wall, paper].forEach((plane, i) => {
        const far = i === 0 ? WALL_Z : PAPER_Z;
        /* The paper is nearer, so it is gone sooner and blurs harder. */
        const gone = i === 0 ? 0.84 : 0.62;
        const soft = i === 0 ? 9 : 18;
        plane.getAnimations().forEach((a) => a.cancel());
        plane.animate(
          [
            { transform: "translateZ(0px)", filter: "blur(0px)", opacity: 1, easing: ACCEL },
            {
              transform: `translateZ(${far * 0.66}px)`,
              filter: `blur(${soft * 0.5}px)`,
              opacity: 0.5,
              offset: gone * 0.7,
              easing: ACCEL,
            },
            {
              transform: `translateZ(${far}px)`,
              filter: `blur(${soft}px)`,
              opacity: 0,
              offset: gone,
            },
            { transform: `translateZ(${far}px)`, filter: `blur(${soft}px)`, opacity: 0 },
          ],
          timing,
        );
      });
    },
    [reducedMotion],
  );

  /* When the wall's own copy of the travelling photograph is taken down.
     Not at the click: the page laid over the wall is not solid, its
     letters are holes, and the letters standing over this strip are
     showing its photograph. Take the strip away at the click and the word
     loses part of its picture for a fifth of a second, at the one place
     everybody is looking. So the wall keeps its copy until the flight has
     grown back over the whole column, and gets it back at the mirror of
     that moment on the way out. */
  const cover = useRef(0);

  /* When the activity's own sheet is called for. */
  const hand = useRef(0);

  useLayoutEffect(() => {
    if (!opened) return;
    /* The second half of the instruction has now been acted on. */
    setTaught(true);
    const strip = opened.from;
    fly(strip, opened.at, false);
    window.clearTimeout(cover.current);
    cover.current = window.setTimeout(
      () => {
        strip.dataset.flying = "true";
      },
      reducedMotion ? 0 : OPEN_MS * COVER,
    );
    /* THE FLIGHT LANDS IN THE COLLECTION.
       There used to be a stop here: the photograph arrived, its name and
       a "See more" button came up beside it, and the collection was one
       more press away. That read as a second page in front of the page
       you asked for. Now the flight is the way in and nothing else: the
       sheet arrives just before the picture settles, so the two moves
       overlap and there is one journey rather than two.
       The landed photograph stays underneath, unseen, because it is what
       flies back into the wall when the sheet closes. */
    window.clearTimeout(hand.current);
    hand.current = window.setTimeout(
      () => onOpen(opened.strip.slug),
      reducedMotion ? 0 : OPEN_MS * HANDOVER,
    );
    return () => {
      window.clearTimeout(cover.current);
      window.clearTimeout(hand.current);
    };
  }, [fly, onOpen, opened, reducedMotion]);

  const close = useCallback(() => {
    if (!opened || shut) return;
    setShut(true);
    /* Measured now, not at open: the strip is where it is today. */
    fly(opened.from, opened.at, true);
    /* Give the wall its photograph back while the flight is still over
       the column, so the letters never stand empty. */
    window.clearTimeout(cover.current);
    cover.current = window.setTimeout(
      () => {
        delete opened.from.dataset.flying;
      },
      reducedMotion ? 0 : SHUT_MS * (1 - COVER),
    );
    window.setTimeout(
      () => {
        /* Let go of the held end state, or the room stays pushed forward. */
        wallRef.current?.getAnimations().forEach((a) => a.cancel());
        paperRef.current?.getAnimations().forEach((a) => a.cancel());
        /* The photograph is back in the wall, in the same commit as the
           flying copy coming off it. */
        delete opened.from.dataset.flying;
        setPeek(null);
        setOpened(null);
        setShut(false);
        opened.focus.focus();
      },
      reducedMotion ? 0 : SHUT_MS,
    );
  }, [fly, opened, reducedMotion, shut]);

  /* The sheet has been closed, so the photograph goes back where it came
     from. The wall never closes itself: the sheet is what the visitor is
     looking at, and this runs when that goes. */
  const sheetWas = useRef(false);
  useEffect(() => {
    const was = sheetWas.current;
    sheetWas.current = Boolean(paused);
    if (was && !paused) close();
  }, [close, paused]);

  useEffect(() => {
    /* Not while the sheet is up: Escape belongs to whatever is in front,
       and the sheet closing is what sends the photograph home. */
    if (!opened || paused) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [close, opened, paused]);

  const onKey = (e: React.KeyboardEvent) => {
    if (opened) return;
    const step = e.shiftKey ? pitch * 4 : pitch;
    if (e.key === "ArrowRight") travel(step);
    else if (e.key === "ArrowLeft") travel(-step);
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={hostRef}
      className="word-wall"
      data-open={opened ? "true" : undefined}
      tabIndex={0}
      role="group"
      aria-label="Photographs of life at Kharis. Use the arrow keys to travel along them, or tab through them."
      onKeyDown={onKey}
      /* Scenery, not a control, while the activity's sheet is over it. */
      inert={paused ? true : undefined}
    >
      {/* The room: the paper and the wall, at two depths under one
          camera. Only these travel, and the perspective lives here rather
          than on the section, because a perspective makes every fixed
          descendant behave as though it were absolute and the opened
          photograph is fixed. */}
      <div className="word-wall__room" ref={roomRef}>
        {/* The wall, full height and always there. */}
        <div className="word-wall__viewport" ref={wallRef}>
          <div
            className="word-wall__rail"
            ref={railRef}
            data-arrived={arrived ? "true" : undefined}
            style={{ width: span * 2 }}
          >
            {[0, 1].map((copy) =>
              strips.map((strip, i) => (
                <div
                  key={`${copy}-${i}`}
                  className="word-wall__strip"
                  data-riser={i < RISERS ? "true" : undefined}
                  style={
                    {
                      width: stripW,
                      marginRight: SEAM,
                      "--rise": RISE_ORDER[i],
                    } as React.CSSProperties
                  }
                  /* The part of the photograph showing through a letter
                     answers like its foot. The foot is a real button for
                     the keyboard; this is the same press for a pointer. */
                  onPointerMove={(e) => {
                    if (e.pointerType !== "mouse" || openRef.current) return;
                    const column = e.currentTarget;
                    const over =
                      e.target !== column.querySelector(".word-wall__grab")
                        ? throughLetter(e.clientX, e.clientY)
                        : false;
                    if (over === column.hasAttribute("data-over")) return;
                    column.toggleAttribute("data-over", over);
                    if (over) setPeek(strip);
                    else setPeek((p) => (p === strip ? null : p));
                  }}
                  onPointerLeave={(e) => {
                    if (!e.currentTarget.hasAttribute("data-over")) return;
                    e.currentTarget.removeAttribute("data-over");
                    if (!openRef.current) setPeek((p) => (p === strip ? null : p));
                  }}
                  onClick={(e) => {
                    const column = e.currentTarget;
                    const foot = column.querySelector<HTMLButtonElement>(".word-wall__grab");
                    // The foot opens itself.
                    if (!foot || e.target === foot) return;
                    if (hostRef.current?.dataset.dragged) return;
                    if (!throughLetter(e.clientX, e.clientY)) return;
                    column.removeAttribute("data-over");
                    setOpened({
                      strip,
                      from: column,
                      focus: foot,
                      at: { x: e.clientX, y: e.clientY },
                    });
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={strip.src} alt="" draggable={false} />
                  {/* The foot, which is the part of this photograph that
                      is not under the paper, and so the only part of it
                      anybody can see or press. */}
                  <button
                    type="button"
                    className="word-wall__grab"
                    onPointerEnter={() => setPeek(strip)}
                    onPointerLeave={() => {
                      /* The overlay taking the pointer is not you looking
                         away: the caption belongs to the wall and goes
                         when the wall does. */
                      if (openRef.current) return;
                      setPeek((p) => (p === strip ? null : p));
                    }}
                    onFocus={() => setPeek(strip)}
                    onBlur={() => setPeek((p) => (p === strip ? null : p))}
                    onClick={(e) => {
                      if (hostRef.current?.dataset.dragged) return;
                      const foot = e.currentTarget;
                      const column = foot.parentElement;
                      if (!column) return;
                      setOpened({
                        strip,
                        /* The whole column, not the foot: the flight has
                           to start as the photograph, and the photograph
                           runs the full height behind the paper. */
                        from: column,
                        focus: foot,
                        /* Where the pointer actually was: the wall parts
                           around that point, not around the middle. */
                        at: { x: e.clientX, y: e.clientY },
                      });
                    }}
                    aria-label={`Step into ${strip.title}. ${strip.alt}`}
                  />
                </div>
              )),
            )}
          </div>
        </div>

        {/* The paper. One plane, nearer the camera than the wall, carrying
          both the sheet and the tab hanging off it: they are printed on
          the same page and they travel as one thing.

          The page, laid over the wall with the word cut out of it.
          A knockout rather than a fill: the letters are holes, so whatever
          photograph is passing behind shows through, a letter can span two
          of them at once, and the glyph is continuous with the wall below
          it. That continuity is the whole effect in the reference. */}
        <div className="word-wall__paper" ref={paperRef}>
          <svg className="word-wall__sheet" ref={sheetRef} aria-hidden preserveAspectRatio="none">
            <defs>
              <mask id={maskId} maskUnits="userSpaceOnUse">
                <rect x="0" y="0" width="100%" height="100%" fill="#fff" />
                <text
                  x="50%"
                  y="100%"
                  textAnchor="middle"
                  className="word-wall__cut"
                  fill="#000"
                  ref={cutRef}
                >
                  {WORD}
                </text>
              </mask>
            </defs>
            <rect
              x="0"
              y="0"
              width="100%"
              height="100%"
              fill="var(--paper)"
              mask={`url(#${maskId})`}
            />
          </svg>

          {/* The page's heading and its line, printed on the same paper
              as the word and hanging off the bottom edge of it. The word
              is a hole in a shape and says nothing to a screen reader, so
              this is the text the page is actually called by. */}
          <div className="word-wall__plaque">
            <h1 id="life-gallery-title" className="word-wall__title" ref={titleRef} tabIndex={-1}>
              Step into life at Kharis
            </h1>
            {/* Three phrases rather than three hyphenated adjectives in a
                row, which is what the heading had to carry before. They are
                things happening, not labels on a kind of life, and naming
                no value outright means none of the other three is
                conspicuously missing. */}
            <p className="word-wall__lede">
              We keep Christ at the centre, with revival in view, and grow into purpose together.
            </p>
            {/* The one thing that is not guessable, said where the heading
                is rather than off in a corner: a caption nobody is looking
                at is not an instruction. It says the next thing to do, so
                it changes once the first has been done, and goes for good
                once a photograph has been opened. Going means going: it
                fades and then closes up, because a plaque holding a blank
                line where an instruction used to be reads as something
                missing rather than something finished. */}
            <p className="word-wall__hint" data-hidden={taught ? "true" : undefined}>
              {moved
                ? `${touch ? "Tap" : "Click"} a photograph to step inside`
                : `${touch ? "Swipe" : "Drag"} to travel along the wall`}
            </p>
          </div>
        </div>
      </div>

      {/* The photograph, forward. It flies out of its strip and the wall
          holds still behind it; the words arrive a beat later, once the
          picture has landed. */}
      {opened ? (
        <div className="word-wall__open" data-shut={shut ? "true" : undefined} ref={shellRef}>
          <button
            type="button"
            className="word-wall__open-scrim"
            onClick={close}
            aria-label="Close this photograph"
          />
          <figure className="word-wall__open-frame" ref={frameRef}>
            {/* The opening the photograph is seen through: the whole strip
                when you leave the wall, the picture when you arrive. */}
            <div className="word-wall__open-aperture" ref={apertureRef}>
              {/* The strip's own file flies, because the browser already
                  has it and the flight cannot wait on a download. The
                  sharp one lands on top of it once it arrives. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="word-wall__open-plate"
                src={opened.strip.src}
                alt={opened.strip.alt}
                draggable={false}
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="word-wall__open-plate word-wall__open-hi"
                src={opened.strip.big}
                alt=""
                draggable={false}
                onLoad={(e) => {
                  e.currentTarget.dataset.ready = "true";
                }}
              />
            </div>
          </figure>
        </div>
      ) : null}

      {peek ? (
        <p className="word-wall__peek" aria-hidden>
          <strong>{peek.title}</strong>
          <span>{peek.caption}</span>
        </p>
      ) : null}
    </div>
  );
}
