"use client";

import {
  cubicBezier,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { useEffect, useRef, useState } from "react";
import type { BookPhoto } from "./data";
import {
  HEADER_PX,
  SCRUB_SPRING,
  cdn,
  cdnSet,
  glidePageTo,
  gotoChapter,
  pinScrollY,
  useCompact,
  useSectionSnap,
  useStageReady,
} from "./motion";

const EASE = cubicBezier(0.65, 0, 0.35, 1);
/** Timeline, as fractions of the pinned scroll. */
const HINT_OUT = [0, 0.05];
const OPEN = [0.06, 0.4];
const READ = 0.47; // resting point: the book lies open on the contents
const ZOOM = [0.56, 0.93];
const PAPER_IN = [0.84, 1.0];

/**
 * The front cover. A closed comic book sits on a dark desk; scrolling swings the cover open on its
 * spine, the open book slides to centre with the contents on the inside cover, then the first page
 * zooms until it fills the screen and the story begins. Phones show one page, so the cover swings
 * away to reveal page one instead.
 */
export function BookCover({ cover, welcome }: { cover: BookPhoto; welcome: BookPhoto }) {
  const sectionRef = useRef<HTMLElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion() ?? false;
  const compact = useCompact();
  const ready = useStageReady();

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start 74px", "end end"] });
  const smooth = useSpring(scrollYProgress, SCRUB_SPRING);
  // Reduced motion: no pin and no scrubbing. Wide screens rest on the open spread with the
  // contents showing; phones, which can't fit a spread, show the closed cover.
  const resting = useMotionValue(0);
  useEffect(() => resting.set(compact ? 0 : READ), [compact, resting]);
  const progress = reduce ? resting : smooth;

  useSectionSnap(sectionRef, [0, READ, 1], !reduce);

  // Track whether the cursor is over the book using pointer events on the element itself —
  // getBoundingClientRect() is unreliable on 3D-transformed elements mid-animation.
  const bookHoveredRef = useRef(false);

  // Desktop only: wheel scroll only drives the book animation when the cursor is directly over
  // the book. If the cursor is elsewhere on the page, skip past the cover section instead.
  useEffect(() => {
    if (compact || reduce) return;
    const onWheel = (e: WheelEvent) => {
      if (bookHoveredRef.current) return; // cursor on book — drive animation normally
      const section = sectionRef.current;
      if (!section) return;
      const travel = section.offsetHeight - (window.innerHeight - HEADER_PX);
      const top = section.getBoundingClientRect().top + window.scrollY - HEADER_PX;
      const f = (window.scrollY - top) / travel;
      if (f <= 0 || f >= 1) return; // outside animation zone
      e.preventDefault();
      glidePageTo(e.deltaY > 0 ? top + travel + 1 : top - 1, 400);
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    return () => window.removeEventListener("wheel", onWheel);
  }, [compact, reduce]);

  // Chapter navigation (TOC or nav buttons) must not trigger the auto-scroll below.
  const suppressAutoScrollRef = useRef(false);
  useEffect(() => {
    const onGoto = () => {
      suppressAutoScrollRef.current = true;
      window.setTimeout(() => {
        suppressAutoScrollRef.current = false;
      }, 1500);
    };
    window.addEventListener("lifebook:goto", onGoto);
    return () => window.removeEventListener("lifebook:goto", onGoto);
  }, []);

  // Once the paper overlay has fully faded in (smooth ≥ 0.99), glide forward so the next
  // section's first content lands at ~20 vh — giving the transition a deliberate landing point.
  useEffect(() => {
    if (reduce) return;
    let fired = false;
    return smooth.on("change", (latest) => {
      if (latest < 0.9) {
        fired = false;
        return;
      }
      if (latest < 0.99 || fired || suppressAutoScrollRef.current) return;
      fired = true;
      const section = sectionRef.current;
      if (!section) return;
      const docBottom = section.getBoundingClientRect().bottom + window.scrollY;
      glidePageTo(docBottom - window.innerHeight * 0.2);
    });
  }, [smooth, reduce]);

  // How far the open spread moves to centre, and how much the first page must grow to fill the pin.
  const pageW = useMotionValue(0);
  const fillScale = useMotionValue(3);
  useEffect(() => {
    const book = bookRef.current;
    const section = sectionRef.current;
    if (!book || !section) return;
    const measure = () => {
      const w = book.offsetWidth;
      const h = book.offsetHeight;
      const pin = section.querySelector<HTMLElement>(".lb-cover__pin");
      pageW.set(w);
      if (pin && w && h) fillScale.set(Math.max(pin.clientWidth / w, pin.clientHeight / h) * 1.04);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(book);
    return () => observer.disconnect();
  }, [pageW, fillScale]);

  const coverTurn = useTransform(progress, OPEN, [0, -180], { ease: EASE });
  const frontVisible = useTransform(
    coverTurn,
    [-180, -90, -89, 0],
    ["hidden", "hidden", "visible", "visible"],
  );
  const spreadShift = useTransform(progress, OPEN, [0, 1], { ease: EASE });
  const zoomT = useTransform(progress, ZOOM, [0, 1], { ease: EASE });
  const scale = useTransform(() => 1 + (fillScale.get() - 1) * zoomT.get());
  // Desktop: the spine slides to the centre (half a page right), then the zoom pulls the right
  // page back to the middle. translate(a) scale(s) maps the page centre (w/2) to a + s * w/2.
  const x = useTransform(() => {
    if (compact) return pageW.get() * spreadShift.get() * (1 - zoomT.get());
    const half = pageW.get() / 2;
    return half * spreadShift.get() - zoomT.get() * scale.get() * half;
  });
  const hintOpacity = useTransform(progress, HINT_OUT, [1, 0]);
  const paper = useTransform(progress, PAPER_IN, [0, 1]);
  const coverShade = useTransform(coverTurn, [0, -90, -180], [0, 0.45, 0]);
  const insideShade = useTransform(coverTurn, [0, -90, -180], [0.5, 0.5, 0]);
  const deskDim = useTransform(progress, ZOOM, [0, 0.6]);

  // Pointer tilt on the closed book, so it feels like an object you could pick up.
  const tiltX = useSpring(0, { stiffness: 120, damping: 18 });
  const tiltY = useSpring(0, { stiffness: 120, damping: 18 });
  const [closed, setClosed] = useState(true);
  useEffect(() => progress.on("change", (v) => setClosed(v < 0.03)), [progress]);
  useEffect(() => {
    if (closed) return;
    tiltX.set(0);
    tiltY.set(0);
  }, [closed, tiltX, tiltY]);
  const onPointerMove = (event: React.PointerEvent) => {
    if (reduce || !closed || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    tiltY.set(((event.clientX - rect.left) / rect.width - 0.5) * 14);
    tiltX.set(-((event.clientY - rect.top) / rect.height - 0.5) * 10);
  };

  const openBook = () => {
    if (reduce) {
      resting.set(READ);
      return;
    }
    const section = sectionRef.current;
    if (section) glidePageTo(pinScrollY(section, READ), 1100);
  };

  return (
    <section
      data-reveal="self"
      ref={sectionRef}
      id="lb-cover"
      className="lb-cover"
      data-ready={ready || undefined}
      data-still={reduce || undefined}
      aria-labelledby="lb-cover-title"
    >
      <div
        className="lb-cover__pin"
        onPointerMove={onPointerMove}
        onPointerLeave={() => {
          tiltX.set(0);
          tiltY.set(0);
        }}
      >
        <motion.div className="lb-cover__desk" aria-hidden="true" />
        <motion.div className="lb-cover__dim" style={{ opacity: deskDim }} aria-hidden="true" />

        <motion.div className="lb-cover__scene" style={{ x, scale }}>
          <motion.div className="lb-cover__drop" style={{ rotateX: tiltX, rotateY: tiltY }}>
            <div
              ref={bookRef}
              className="lb-cover__book"
              onPointerEnter={() => {
                bookHoveredRef.current = true;
              }}
              onPointerLeave={() => {
                bookHoveredRef.current = false;
              }}
            >
              {/* Page one, under the cover. It becomes the whole screen. */}
              <div className="lb-cover__first lb-paper">
                <div className="lb-cover__first-art">
                  <img
                    src={cdn(welcome.src, 1600)}
                    srcSet={cdnSet(welcome.src, [640, 1000, 1600, 2200])}
                    sizes="100vw"
                    alt={welcome.alt}
                    style={{ objectPosition: welcome.position }}
                  />
                </div>
                <p className="lb-caption lb-cover__first-caption">Come and behold the life</p>
                <span className="lb-cover__folio" aria-hidden="true">
                  01
                </span>
              </div>
              <span className="lb-cover__edges" aria-hidden="true" />

              {/* The cover board: front outside, contents inside. */}
              <motion.div className="lb-cover__board" style={{ rotateY: coverTurn }}>
                <motion.div className="lb-cover__front" style={{ visibility: frontVisible }}>
                  <div className="lb-cover__art">
                    <img
                      src={cdn(cover.src, 900)}
                      srcSet={cdnSet(cover.src, [480, 900, 1300])}
                      sizes="(max-width: 899px) 86vw, 34vw"
                      alt=""
                      style={{ objectPosition: cover.position }}
                    />
                  </div>
                  <div className="lb-cover__masthead">
                    <span className="lb-cover__issue">KP2 Comic</span>
                  </div>
                  <div
                    className="lb-cloth lb-cover__cloth lb-cover__title"
                    role="img"
                    aria-label="Life in KP2"
                  >
                    <span className="lb-cloth__rod" aria-hidden="true" />
                    <div className="lb-cloth__flat" aria-hidden="true">
                      <span>Life in</span>
                      <span>KP2</span>
                    </div>
                  </div>
                  <span className="lb-burst lb-cover__burst" aria-hidden="true">
                    <span>Beyond Sundays!</span>
                  </span>
                  <p className="lb-cover__byline">
                    <span>By</span>
                    <strong>Jesus Christ</strong>
                    <span>The Head of the Church</span>
                  </p>
                  <motion.span
                    className="lb-cover__shade"
                    style={{ opacity: coverShade }}
                    aria-hidden="true"
                  />
                  <button
                    type="button"
                    className="lb-cover__open"
                    aria-label="Open Life in KP2 comic"
                    onClick={openBook}
                    tabIndex={closed ? 0 : -1}
                    disabled={!closed}
                  />
                </motion.div>

                <nav className="lb-cover__inside lb-paper" aria-label="The book of life">
                  <p className="lb-kicker">Written in the</p>
                  <h2 className="lb-cover__contents-title">The book of life</h2>
                  <ol className="lb-contents lb-cover__contents-list">
                    {[
                      { id: "lb-origin", label: "What is KP2 really about?" },
                      { id: "lb-events", label: "Our Moments" },
                      { id: "lb-more", label: "More of what we do" },
                      { id: "lb-you", label: "Your chapter" },
                    ].map((chapter, index) => (
                      <li key={chapter.id}>
                        <button type="button" onClick={() => gotoChapter({ chapter: chapter.id })}>
                          <span className="lb-contents__number">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span>{chapter.label}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                  <p className="lb-cover__note">
                    You&apos;re inside the book. Scroll on to explore life at Kharis Phase 2.
                  </p>
                  <motion.span
                    className="lb-cover__shade"
                    style={{ opacity: insideShade }}
                    aria-hidden="true"
                  />
                </nav>
              </motion.div>
            </div>
          </motion.div>
        </motion.div>

        <h1 id="lb-cover-title" className="sr-only">
          Life at Kharis Phase 2
        </h1>

        <motion.button
          type="button"
          className="lb-cover__hint"
          style={{ opacity: hintOpacity }}
          onClick={openBook}
        >
          Open the book
          <span className="material-symbols-outlined" aria-hidden="true">
            south
          </span>
        </motion.button>

        <motion.div className="lb-cover__paper" style={{ opacity: paper }} aria-hidden="true" />
      </div>
    </section>
  );
}
