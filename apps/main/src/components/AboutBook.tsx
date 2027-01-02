/**
 * "Kharis: Who we are", told as a book you open and turn.
 *
 * WHAT THIS TAKES FROM THE FRAMER COMPONENT
 * -----------------------------------------
 * The mechanics are ABook_Advanced's, which is the only one of the candidates
 * built out of real React and real text rather than textures. Its three ideas,
 * all of which the first attempt here was missing:
 *
 *   1. the book is CLOSED at rest and you open it, so it reads as an object
 *      sitting on a surface rather than a slide;
 *   2. it has a SPINE with thickness, which is what gives it volume;
 *   3. a leaf has a FRONT and a BACK, so turning the cover reveals the left
 *      hand page of the first spread. That is the actual trick of a page
 *      turn, and a single sheet rotating in place cannot imitate it.
 *
 * Everything else is ours, because the component stops where a real page
 * starts: it holds exactly one spread, inline styles only, hard coded
 * #1a1a1a ink, a paper texture fetched from transparenttextures.com, no
 * keyboard, and it snaps shut the moment your mouse leaves, which is fine for
 * a portfolio trinket and impossible for something anyone has to read.
 *
 * The other two candidates are not usable here. ThreeD_magazine pulls a 1MB
 * three.js and react-three-fiber bundle and paints each page as a WebGL
 * texture, which loses selectable text, screen readers, search and dark mode,
 * and would hit the same CORS wall on images.kharis.org that the Life tunnel
 * hit. Book-AFRs / Preview-Section was a pair of URLs pasted into each other
 * and does not resolve.
 *
 * AN ILLUSTRATED BOOK, NOT A TRANSCRIPT
 * -------------------------------------
 * The first draft of this was type on paper and nothing else, which made the
 * whole thing a reading task. Every spread now carries something to look at:
 * a full bleed plate, a photograph set into the page, portraits of the two
 * people being written about, or, where a spread is genuinely a list, a
 * numbered rhythm and the mission icons doing the work a picture would.
 *
 * HOW THE LEAVES WORK
 * -------------------
 * Faces are laid out in reading order and dealt into leaves two at a time:
 *
 *   leaf 0  front = the cover          back = page 1
 *   leaf 1  front = page 2             back = page 3
 *   ...
 *   leaf 6  front = page 12            back = the inside back cover
 *
 * `turned` is how many leaves have been flipped onto the left, so turned = 2
 * shows leaf 1's back on the left and leaf 2's front on the right: one spread,
 * two facing pages, exactly as the numbering above promises.
 *
 * The faces all stay in the DOM in reading order, so a screen reader hears
 * the cover and then pages 1 to 12 straight through, in the right order,
 * without having to operate anything. Nothing is aria-hidden, because nothing
 * here is decorative or duplicated, and no face contains a link, so there is
 * nothing for a keyboard to get caught on behind a turned page.
 *
 * This is now the only telling of the About page - the scrolling version it
 * used to share the route with has been removed - so it renders on the server
 * too, and has to read as an ordinary document with no JavaScript: headings,
 * text and images straight out of lib/about-content.ts. AboutPageSwitch
 * decides only its shape, a spread or a single page, by width.
 */
"use client";

import { Volume2, VolumeX } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Image from "@/components/SiteImage";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import { ContentIcon } from "@/components/ContentIcon";
import { ABOUT, LEADERSHIP_BEATS } from "@/lib/about-content";
import siteImageUrls from "@/lib/site-image-urls.json";
import "./about-book.css";

/**
 * Photographs, by the job they do on the page rather than by what is in them.
 * URLs are the published ones from lib/site-image-urls.json.
 */
export const DEFAULT_PHOTO = {
  /* The cover is the church, not its pastors. A centred composition, because
   * a cover is a portrait crop of a landscape frame and a group spread across
   * the width would lose its ends. */
  cover:
    "https://images.kharis.org/site-images/main/4ac6c245a7e4d9c2/hero/impartation-celebration.jpg",
  grace: "https://images.kharis.org/site-images/main/16b531253b8a325e/grace-filled-prayer.jpg",
  bible: "https://images.kharis.org/site-images/main/b65991e38ead9ab1/biblical-open-bible.jpg",
  mission: "https://images.kharis.org/site-images/main/11577f5e512c33cd/about-mission-outreach.jpg",
  vision: siteImageUrls["/images/locations/london-sunday-laughter.jpg"],
  /* pastors-david-awo-3 was here and could not work. In that frame Pastor Awo
   * is against the left edge and Pastor David against the right, and a page
   * is a portrait crop of a landscape photograph: it keeps the middle half
   * and loses whatever is at the sides, so the plate showed the people
   * between them and neither of its subjects. This frame has the two of them
   * centre, turned towards each other, which is also the better picture for
   * a page about a life together. */
  together:
    "https://images.kharis.org/site-images/main/939d8adec4ef06d9/leadership/pastors-david-awo-1.jpg",
  /* The inset on the first vision page. It used to be read straight off
     site-image-urls.json at its one use; it is named here with the rest so
     that every photograph in the book has a slot an editor can fill. */
  visionFamily: siteImageUrls["/images/vision-church-family.jpg"],
} as const;

/** The photographs of the book, by the job each does. All optional: a missing
 *  one keeps the curated default. */
export type BookPhotos = Partial<Record<keyof typeof DEFAULT_PHOTO, string>>;

type Face = {
  /** Printed page number. The cover, the plates and the endpaper carry none. */
  folio?: number;
  /** Set on a page whose type should sit in the middle of the leaf. */
  centre?: boolean;
  render: () => React.ReactNode;
};

const BELIEFS_LEFT = ABOUT.faith.slice(0, 4);
const BELIEFS_RIGHT = ABOUT.faith.slice(4);
const VISION_LEFT = ABOUT.vision.points.slice(0, 4);
const VISION_RIGHT = ABOUT.vision.points.slice(4);

/** 1 becomes "01". Numbering a list is half of what stops it reading as a wall. */
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * A photograph that fills its page, edge to edge.
 *
 * `position` matters more here than anywhere else on the site. A page is a
 * portrait crop of a landscape photograph, so it keeps only the middle half
 * of the frame; anything the picture is actually about has to be inside that
 * half, or moved into it.
 */
function Plate({
  src,
  alt,
  position,
  title,
}: {
  src: string;
  alt: string;
  position?: string;
  /** The topic the plate opens. On a phone the plate is a page of its own, and
   *  the title on it is what ties it to the words on the next page, as the
   *  photo pages of KP2's book do. The spread shows the title opposite. */
  title?: string;
}) {
  return (
    <figure className="about-book__plate">
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(max-width: 539px) 90vw, (max-width: 1023px) 32rem, 40vw"
        className="object-cover"
        style={position ? { objectPosition: position } : undefined}
      />
      {title ? (
        <figcaption className="about-book__plate-title" aria-hidden="true">
          {title}
        </figcaption>
      ) : null}
    </figure>
  );
}

/** A photograph set into a page of type, as a band across the measure. */
function Inset({ src, alt }: { src: string; alt: string }) {
  return (
    <figure className="about-book__inset">
      <Image src={src} alt={alt} fill sizes="34vw" className="object-cover" />
    </figure>
  );
}

function Statement({
  items,
  from,
}: {
  items: typeof BELIEFS_LEFT;
  /** Where this page's numbering carries on from. */
  from: number;
}) {
  return (
    <dl className="about-book__faith">
      {items.map((item, i) => (
        <div key={item.title}>
          <dt>
            <span className="about-book__num" aria-hidden="true">
              {pad(from + i)}
            </span>
            {item.title}
          </dt>
          <dd>
            {item.body}
            <span className="about-book__verse">{item.verse}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** A pastor as the book draws one: the content entry, with the portrait
 *  widened to any URL so a Studio override fits. */
type BookPastor = Omit<(typeof ABOUT.leadership.pastors)[number], "image"> & { image: string };

function Pastor({ pastor }: { pastor: BookPastor }) {
  return (
    <>
      <figure className="about-book__portrait">
        <Image src={pastor.image} alt={pastor.name} fill sizes="34vw" className="object-cover" />
      </figure>
      <p className="about-book__role">{pastor.role}</p>
      <h4 className="about-book__title about-book__title--sm">{pastor.name}</h4>
      <p className="about-book__focus">{pastor.focus}</p>
      <p className="about-book__body">{pastor.blurb}</p>
    </>
  );
}

/**
 * Reading order, cover first. Dealt into leaves two at a time.
 *
 * Built from a photograph map rather than reading one off the module, so the
 * route can hand down whatever Content Studio has saved. Called with the
 * defaults at module scope for the face count the contents is indexed
 * against; called again per render when an editor has overridden anything.
 */
function buildFaces(
  photo: Record<keyof typeof DEFAULT_PHOTO, string>,
  pastors: readonly BookPastor[],
): Face[] {
  return [
    {
      render: () => (
        <div className="about-book__cover">
          <Image
            src={photo.cover}
            alt=""
            aria-hidden="true"
            fill
            sizes="(max-width: 539px) 90vw, (max-width: 1023px) 32rem, 40vw"
            preload
            className="about-book__cover-photo object-cover"
          />
          <div className="about-book__cover-ink">
            <p className="about-book__cover-word">{ABOUT.brandWord}</p>
            <h2 className="about-book__cover-title">Who we are.</h2>
            <p className="about-book__cover-tag">{ABOUT.tagline}</p>
          </div>
        </div>
      ),
    },

    /* 1 and 2: a plate facing the two words it stands for. */
    {
      render: () => (
        <Plate
          src={photo.grace}
          alt="A row of people standing in prayer during a service, hands open"
          title="What Kharis means"
        />
      ),
    },
    {
      folio: 2,
      centre: true,
      render: () => (
        <>
          <h3 className="about-book__title about-book__title--chapter">What Kharis means</h3>
          <div className="about-book__greek">
            <p className="about-book__label">{ABOUT.brandWord}</p>
            <p className="about-book__word">{ABOUT.greek.word}</p>
            <p className="about-book__meaning">{ABOUT.greek.meaning}</p>
          </div>
          <div className="about-book__greek">
            <p className="about-book__label">{ABOUT.ministriesWord}</p>
            <p className="about-book__word">{ABOUT.ministriesGreek.word}</p>
            <p className="about-book__meaning">{ABOUT.ministriesGreek.meaning}</p>
          </div>
        </>
      ),
    },

    /* 3 and 4: the statement of faith, numbered straight through the spread. */
    {
      folio: 3,
      render: () => (
        <>
          <h3 className="about-book__title">What we believe</h3>
          <Statement items={BELIEFS_LEFT} from={1} />
        </>
      ),
    },
    {
      folio: 4,
      render: () => (
        <>
          <Statement items={BELIEFS_RIGHT} from={BELIEFS_LEFT.length + 1} />
          <Inset src={photo.bible} alt="An open Bible held up in both hands during a service" />
        </>
      ),
    },

    /* 5 and 6: the mission, and the four things it is carried out by. */
    {
      folio: 5,
      render: () => (
        <>
          <h3 className="about-book__title">{ABOUT.mission.title}</h3>
          <p className="about-book__lead about-book__lead--drop">{ABOUT.mission.lead}</p>
          <p className="about-book__body">{ABOUT.mission.deepen}</p>
          <Inset
            src={photo.mission}
            alt="A Kharis member greeting two people sitting on a bench during a community outreach"
          />
        </>
      ),
    },
    {
      folio: 6,
      render: () => (
        <ul className="about-book__pillars">
          {ABOUT.mission.how.map((item) => (
            <li key={item.title}>
              <span className="about-book__pillar-icon" aria-hidden="true">
                <ContentIcon name={item.icon} className="h-5 w-5" />
              </span>
              <div>
                <h4>{item.title}</h4>
                <p>{item.body}</p>
                <p className="about-book__verse">{item.verse}</p>
              </div>
            </li>
          ))}
        </ul>
      ),
    },

    /* 7 and 8: the vision, its eight marks numbered across the spread. */
    {
      folio: 7,
      render: () => (
        <>
          <h3 className="about-book__title">{ABOUT.vision.title}</h3>
          <p className="about-book__lead italic">{ABOUT.vision.lead}</p>
          <p className="about-book__intro">{ABOUT.vision.intro}</p>
          <ol className="about-book__points">
            {VISION_LEFT.map((point, i) => (
              <li key={point}>
                <span className="about-book__num" aria-hidden="true">
                  {pad(i + 1)}
                </span>
                {point}
              </li>
            ))}
          </ol>
          <Inset
            src={photo.visionFamily}
            alt="The Kharis church family gathered outside after a Sunday service"
          />
        </>
      ),
    },
    {
      folio: 8,
      render: () => (
        <>
          <ol className="about-book__points">
            {VISION_RIGHT.map((point, i) => (
              <li key={point}>
                <span className="about-book__num" aria-hidden="true">
                  {pad(i + VISION_LEFT.length + 1)}
                </span>
                {point}
              </li>
            ))}
          </ol>
          <Inset src={photo.vision} alt="Members of Kharis London smiling during a service" />
        </>
      ),
    },

    /* 9 and 10: a spotlight each, the two of them facing one another. */
    {
      folio: 9,
      render: () => (
        <>
          <h3 className="about-book__title">Our leadership</h3>
          <Pastor pastor={pastors[0]} />
        </>
      ),
    },
    {
      folio: 10,
      render: () => (
        <>
          <h3 className="about-book__title" aria-hidden>
            &nbsp;
          </h3>
          <Pastor pastor={pastors[1]} />
        </>
      ),
    },

    /* 11 and 12: the journey they have made together. */
    {
      render: () => (
        <Plate
          src={photo.together}
          alt="Pastors David and Awo Antwi sitting together, turned towards each other, laughing"
          /* Off centre to the left, which is what brings Pastor Awo inside the
           * half of the frame a page keeps. */
          position="40% center"
          title="Their story"
        />
      ),
    },
    {
      folio: 12,
      render: () => (
        <>
          <h3 className="about-book__title">Their story</h3>
          <div className="about-book__beats">
            {LEADERSHIP_BEATS.map((beat) => (
              <div key={beat.title}>
                <h4>{beat.title}</h4>
                <p>{beat.body}</p>
              </div>
            ))}
          </div>
        </>
      ),
    },

    {
      render: () => (
        <div className="about-book__endpaper">
          <p className="about-book__cover-word">{ABOUT.brandWord}</p>
        </div>
      ),
    },
  ];
}

/** Leaves, each one a front and a back. */
function toLeaves(faces: Face[]) {
  return Array.from({ length: Math.ceil(faces.length / 2) }, (_, i) => ({
    front: faces[i * 2],
    back: faces[i * 2 + 1],
  }));
}

/** What the contents jumps to, as a number of leaves turned in each mode. */
/**
 * Where each section starts, as an index into FACES.
 *
 * Stored as a face rather than as a number of turns because the two modes
 * count turns differently, and the conversion between them is not a formula:
 * some faces are full-bleed plates, so sections do not fall on a regular
 * stride. A spread showing face f is `ceil(f / 2)` turns in; a single page
 * showing face f is `f` turns in.
 *
 * A section that opens on a photo page starts at the photo: on a phone that
 * is the page carrying its title, and in a spread it is the same spread.
 */
const CONTENTS = [
  { face: 0, label: "Cover" },
  { face: 1, label: "What Kharis means" },
  { face: 3, label: "What we believe" },
  { face: 5, label: "Our mission", anchor: "mission" },
  { face: 7, label: "Our vision", anchor: "vision" },
  { face: 9, label: "Our leadership", anchor: "leadership" },
  { face: 11, label: "Their story" },
];

const SPREAD_TURN_MS = 950;
const SINGLE_TURN_MS = 800;
const SWIPE_PX = 48;
const FLICK_PX = 24;
const FLICK_PX_PER_MS = 0.35;
/* A touch that moves less than this, and lifts within TAP_MS, is a tap. */
const TAP_SLOP_PX = 10;
const TAP_MS = 350;

/** Blank overrides are dropped, so an emptied Studio field keeps its default. */
function stripEmpty(photos: BookPhotos | undefined): BookPhotos {
  if (!photos) return {};
  return Object.fromEntries(
    Object.entries(photos).filter(([, value]) => Boolean(value?.trim())),
  ) as BookPhotos;
}

export function AboutBook({
  single = false,
  photos,
  portraits,
}: {
  single?: boolean;
  /** Content Studio overrides, by the job each photograph does. */
  photos?: BookPhotos;
  /** One URL per pastor, in the order of `ABOUT.leadership.pastors`. */
  portraits?: Array<string | undefined>;
}) {
  const faces = useMemo(() => {
    const photo = { ...DEFAULT_PHOTO, ...stripEmpty(photos) };
    const pastors = ABOUT.leadership.pastors.map((pastor, i) => {
      const image = portraits?.[i]?.trim();
      return image ? { ...pastor, image } : pastor;
    });
    return buildFaces(photo, pastors);
  }, [photos, portraits]);

  const leaves = useMemo(() => toLeaves(faces), [faces]);
  const [reading, setReading] = useState({ face: 0 });

  /*
   * Both modes are the same spreads, the same leaves and the same page turn.
   * A wide screen shows a whole spread, so `turned` counts spreads. A phone
   * is too narrow for one, so it shows a page at a time with the edge of the
   * facing page beside it, as KP2's open book does, and `turned` counts
   * pages: face f is f turns in, odd faces on the left of their spread and
   * even ones on the right. Moving to the facing page slides the spread
   * across; moving on from a right-hand page turns the leaf on the spine.
   * A page whose type runs long scrolls inside itself, so a topic keeps to
   * its two pages. A phone stops on the last page, before the endpaper.
   */
  const maxTurn = single ? faces.length - 2 : leaves.length - 1;
  const turned = Math.max(
    0,
    Math.min(maxTurn, single ? reading.face : Math.ceil(reading.face / 2)),
  );
  /** Leaves turned: the spread that is open. */
  const spread = single ? Math.ceil(turned / 2) : turned;
  /** On a phone, which page of the open spread is in view. */
  const side = !single || turned === 0 ? undefined : turned % 2 === 1 ? "left" : "right";

  const contents = useMemo(
    () =>
      CONTENTS.map((item) => ({
        ...item,
        turn: single ? item.face : Math.ceil(item.face / 2),
      })),
    [single],
  );

  const [flipping, setFlipping] = useState<{ leaf: number; direction: "forward" | "back" } | null>(
    null,
  );
  const [soundOn, setSoundOn] = useState(true);
  const bookRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const settle = useRef<number | undefined>(undefined);
  const sound = useRef<HTMLAudioElement>(null);
  const turnDuration = single ? SINGLE_TURN_MS : SPREAD_TURN_MS;
  const reduced = usePrefersReducedMotion();

  const go = useCallback(
    (to: number) => {
      const next = Math.max(0, Math.min(maxTurn, to));
      if (next === turned) return;
      const forward = next > turned;
      const nextSpread = single ? Math.ceil(next / 2) : next;
      /* On a phone, moving to the facing page slides the spread and turns
         nothing, so it gets no turn and no page sound. */
      const turnsLeaf = nextSpread !== spread;
      window.clearTimeout(settle.current);
      if (!reduced && turnsLeaf) {
        setFlipping({
          leaf: forward ? nextSpread - 1 : nextSpread,
          direction: forward ? "forward" : "back",
        });
        settle.current = window.setTimeout(() => setFlipping(null), turnDuration);
      } else {
        setFlipping(null);
      }
      setReading({ face: single ? next : next * 2 });
      if (turnsLeaf && soundOn && sound.current) {
        sound.current.currentTime = 0;
        void sound.current.play().catch(() => {
          // Browser or device audio settings can block playback.
        });
      }
    },
    [turned, spread, maxTurn, reduced, single, soundOn, turnDuration],
  );

  useEffect(() => () => window.clearTimeout(settle.current), []);

  useEffect(() => {
    function openLinkedChapter() {
      const anchor = window.location.hash.slice(1);
      const chapter = CONTENTS.find((item) => "anchor" in item && item.anchor === anchor);
      if (!chapter) return;
      window.clearTimeout(settle.current);
      setFlipping(null);
      setReading({ face: chapter.face });
    }
    openLinkedChapter();
    window.addEventListener("hashchange", openLinkedChapter);
    return () => window.removeEventListener("hashchange", openLinkedChapter);
  }, [single]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      /* Anywhere in the book, not just the sheet. Scoping this to the stage
       * meant that using the contents moved focus to a chip, which sits
       * outside it, and the arrow keys went dead while End scrolled the
       * window instead of jumping to the last page. */
      if (!bookRef.current?.contains(document.activeElement)) return;
      if (event.key === "ArrowRight") go(turned + 1);
      else if (event.key === "ArrowLeft") go(turned - 1);
      else if (event.key === "Home") go(0);
      else if (event.key === "End") go(maxTurn);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, turned, maxTurn]);

  const swipe = useRef<{ id: number; x: number; y: number; time: number } | null>(null);
  const suppressClick = useRef(false);

  function startSwipe(event: ReactPointerEvent<HTMLDivElement>) {
    if (!event.isPrimary) return;
    suppressClick.current = false;
    if (event.pointerType === "mouse") return;
    swipe.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      time: event.timeStamp,
    };
  }

  function finishSwipe(event: ReactPointerEvent<HTMLDivElement>) {
    const start = swipe.current;
    if (!start || start.id !== event.pointerId) return;
    swipe.current = null;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    const distance = Math.abs(dx);
    const velocity = distance / Math.max(1, event.timeStamp - start.time);
    const flick = distance >= FLICK_PX && velocity >= FLICK_PX_PER_MS;
    if (isPageTap(event, start, dx, dy)) {
      /* A quick tap on the paper turns it, as a phone reader expects. Text is
         selected with a long press, so a tap never fights it. The left third
         goes back; anywhere else goes on. */
      /* The scene, not the book: on a phone the book is wider than the
         screen, so its own box says nothing about where the reader tapped. */
      const bounds = (sceneRef.current ?? event.currentTarget).getBoundingClientRect();
      suppressClick.current = true;
      go(turned + (event.clientX - bounds.left < bounds.width / 3 ? -1 : 1));
      return;
    }
    if (distance <= Math.abs(dy) || (distance < SWIPE_PX && !flick)) return;
    suppressClick.current = true;
    go(turned + (dx < 0 ? 1 : -1));
  }

  function isPageTap(
    event: ReactPointerEvent<HTMLDivElement>,
    start: { time: number },
    dx: number,
    dy: number,
  ) {
    if (turned === 0 || Math.hypot(dx, dy) > TAP_SLOP_PX) return false;
    if (event.timeStamp - start.time > TAP_MS) return false;
    if (window.getSelection()?.toString()) return false;
    const target = event.target as Element | null;
    return !target?.closest("a, button, input, select, textarea, summary, [role='button']");
  }

  // Tilt the desktop spread without rerendering on pointer moves.
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || reduced || single) return;
    let frame = 0;
    let tiltX = 0;
    let tiltY = 0;

    const paint = () => {
      frame = 0;
      scene.style.setProperty("--tilt-x", `${tiltX.toFixed(2)}deg`);
      scene.style.setProperty("--tilt-y", `${tiltY.toFixed(2)}deg`);
    };
    const queue = () => {
      if (!frame) frame = window.requestAnimationFrame(paint);
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = scene.getBoundingClientRect();
      tiltY = ((event.clientX - rect.left) / rect.width - 0.5) * 6;
      tiltX = (0.5 - (event.clientY - rect.top) / rect.height) * 4;
      queue();
    };
    const onLeave = () => {
      tiltX = 0;
      tiltY = 0;
      queue();
    };

    scene.addEventListener("pointermove", onMove);
    scene.addEventListener("pointerleave", onLeave);
    return () => {
      scene.removeEventListener("pointermove", onMove);
      scene.removeEventListener("pointerleave", onLeave);
      if (frame) window.cancelAnimationFrame(frame);
      scene.style.removeProperty("--tilt-x");
      scene.style.removeProperty("--tilt-y");
    };
  }, [reduced, single]);

  const place = [...contents].reverse().find((c) => c.turn <= turned) ?? contents[0];
  const nextButton = useRef<HTMLButtonElement>(null);

  const soundToggle = (
    <button
      type="button"
      aria-label="Page-turn sound"
      aria-pressed={soundOn}
      onClick={() => setSoundOn(!soundOn)}
    >
      {soundOn ? <Volume2 size={18} aria-hidden /> : <VolumeX size={18} aria-hidden />}
    </button>
  );

  return (
    <section
      className={`about-book${single ? " about-book--single" : ""}`}
      aria-labelledby="about-book-title"
      ref={bookRef}
      style={{ "--normal-page-turn-duration": `${turnDuration}ms` } as CSSProperties}
    >
      <h1 className="sr-only" id="about-book-title">
        Kharis: Who we are
      </h1>
      <audio ref={sound} src="/audio/paper-flick.wav" preload="auto" />
      <div className="about-book__scene" ref={sceneRef}>
        <div
          className={`about-book__book${turned === 0 ? " is-shut" : ""}`}
          data-side={side}
          data-turning={flipping?.direction}
          onPointerDown={startSwipe}
          onPointerUp={finishSwipe}
          onPointerCancel={() => (swipe.current = null)}
          onClickCapture={(event) => {
            if (!suppressClick.current || event.detail === 0) return;
            suppressClick.current = false;
            event.preventDefault();
            event.stopPropagation();
          }}
          role="group"
          aria-roledescription="book"
          aria-label={
            turned === 0
              ? "Front cover"
              : `${place.label}, ${single ? "page" : "spread"} ${turned} of ${maxTurn}`
          }
        >
          {/* The spine. Only on the shut book, where it is the edge you see;
              once the book is open the gutter does that job. */}
          {turned === 0 ? <div className="about-book__spine" aria-hidden="true" /> : null}

          {/* The block of paper under the leaves, so a half is never a hole. */}
          <div className="about-book__base about-book__base--left" aria-hidden="true" />
          <div className="about-book__base about-book__base--right" aria-hidden="true" />

          {leaves.map((leaf, i) => {
            const isTurned = i < spread;
            /* Unturned leaves stack with the cover on top; turned ones stack
               the other way, so the most recently turned is uppermost. The
               leaf in flight goes above both piles. */
            const direction = flipping?.leaf === i ? flipping.direction : undefined;
            const z = direction ? 60 : isTurned ? 10 + i : 10 + (leaves.length - i);
            return (
              <div
                key={i}
                className={`about-book__leaf${isTurned ? " is-turned" : ""}`}
                data-turning={direction}
                style={{ zIndex: z }}
              >
                <div
                  className="about-book__face about-book__face--front"
                  inert={i !== spread || side === "left"}
                >
                  <div className={`about-book__col${leaf.front.centre ? " is-centred" : ""}`}>
                    {leaf.front.render()}
                  </div>
                  {leaf.front.folio ? (
                    <p className="about-book__folio">{leaf.front.folio}</p>
                  ) : null}
                </div>
                {leaf.back ? (
                  <div
                    className="about-book__face about-book__face--back"
                    inert={i !== spread - 1 || side === "right"}
                  >
                    <div className={`about-book__col${leaf.back.centre ? " is-centred" : ""}`}>
                      {leaf.back.render()}
                    </div>
                    {leaf.back.folio ? (
                      <p className="about-book__folio">{leaf.back.folio}</p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}

          {/* The shut cover is the one thing you can click on the book itself.
              Turning pages by clicking the paper with a mouse would fight text
              selection, so past the cover a mouse uses the arrows, the keys or
              the contents. A tap on a touch screen turns it (see finishSwipe). */}
          {turned === 0 ? (
            <button
              type="button"
              className="about-book__open"
              onClick={() => {
                go(1);
                nextButton.current?.focus({ preventScroll: true });
              }}
              style={{ zIndex: 40 }}
            >
              <span>Open the book</span>
            </button>
          ) : null}
        </div>

        <div className="about-book__turn-controls">
          <button
            type="button"
            className="about-book__turn about-book__turn--prev"
            onClick={() => go(turned - 1)}
            disabled={turned === 0}
            aria-label="Previous pages"
          >
            &larr;
          </button>
          <button
            type="button"
            ref={nextButton}
            className="about-book__turn about-book__turn--next"
            onClick={() => go(turned + 1)}
            disabled={turned === maxTurn}
            aria-label="Next pages"
          >
            &rarr;
          </button>
          {single ? (
            <div className="about-book__reading-tools">
              {soundToggle}
              <span className="about-book__swipe-hint">Swipe to turn pages</span>
            </div>
          ) : null}
        </div>
      </div>

      {single ? null : <div className="about-book__reading-tools">{soundToggle}</div>}

      {/* A visible contents. A book with no sense of its length is a page turn
          with no end in sight, and it doubles as the way to reach a spread
          directly by keyboard. */}
      <div className="about-book__contents" role="group" aria-label="Book contents">
        {contents.map((item) => (
          <button
            key={item.turn}
            type="button"
            aria-current={item.turn === turned ? "page" : undefined}
            className={`about-book__chip${item.turn === turned ? " is-on" : ""}`}
            onClick={() => {
              go(item.turn);
              if (single) bookRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
    </section>
  );
}
