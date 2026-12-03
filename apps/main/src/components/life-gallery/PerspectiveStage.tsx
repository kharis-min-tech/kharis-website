/**
 * The gallery stage: an endless perspective rail of the church's own
 * photographs, receding to a vanishing point.
 *
 * This replaced a WebGL hall - a real room on a cylinder, with walls, a
 * ceiling, a floor and a camera you walked down it. The hall was the better
 * idea on paper and the worse thing to look at: a curved wall is drawn as
 * flat facets, so its bottom edge came out in steps, the frames read as
 * slabs however they were tuned, and the whole thing cost a WebGL context,
 * three.js, a fallback path for the browsers that would not give one, and a
 * patience timer for the ones that were slow about it. This is DOM and CSS.
 * It cannot fail to start, it has nothing to tear down, and it is the shape
 * the page was reaching for in the first place.
 *
 * TWO THINGS THE COMPONENT DOES NOT DO ON ITS OWN
 * -----------------------------------------------
 * 1. It has no notion of being clicked. No handler, no link, not even a
 *    pointer cursor - as shipped it is a decoration you watch. Opening a
 *    photograph is most of what this page is for, so clicks are delegated
 *    here instead: every card renders a plain <img> carrying the src we
 *    gave it, so the clicked image's src maps straight back to a slug. That
 *    keeps the vendored file untouched, which matters because an edit to it
 *    is an edit to re-apply every time the source is re-fetched.
 *
 *    It cycles our photographs to fill the rail, so the same one appears
 *    several times. Clicking any copy opens the right activity.
 *
 * 2. It takes no defaults of its own. Framer injects those from a
 *    component's property controls on the canvas, so used directly in React
 *    every prop arrives undefined and the layout maths goes to NaN. Every
 *    number below is its OWN declared default, read out of its property
 *    controls. The four exceptions are commented where they are passed.
 *
 * WHAT IT CANNOT DO, AND WHO COVERS IT
 * ------------------------------------
 * The rail moves on its own and takes no wheel, drag or key: there is no
 * way to walk it, only to wait for a photograph to come round. That is fine
 * as the loud half of the page and useless as the only half, which is why
 * the complete list of activities is a sibling of this component that is
 * always in the markup - the thing a crawler reads, a screen reader
 * announces, and anyone who has asked for less motion is shown first.
 */
"use client";

import dynamic from "next/dynamic";
import { useCallback, useMemo, useRef } from "react";
import { TEXTURE_WIDTHS, textureUrl } from "@/lib/image-cdn";
import type { GalleryWork } from "@/lib/life-gallery";
import { useHeroSize } from "@/lib/use-hero-size";
import { useMediaQuery } from "@/lib/use-media-query";

const InfinitePerspective = dynamic(() => import("@/vendor/framer/InfinitePerspectiveGallery.js"), {
  ssr: false,
  loading: () => <div className="life-gallery__loading" aria-hidden />,
});

export type GalleryStageProps = {
  works: GalleryWork[];
  /**
   * Whether the visitor has stepped inside.
   *
   * Until they have, the rail is scenery behind the invitation: it still
   * moves, because a still photograph is not much of an invitation, but it
   * takes no input at all, so the page scrolls the way any other page does.
   */
  active: boolean;
  /** Open the detail view for this work. */
  onOpen: (slug: string) => void;
  /**
   * An activity sheet is open over the top.
   *
   * The rail stops while it is. The visitor has asked to look at one
   * photograph, and a gallery still sliding behind the sheet is both a
   * distraction and work nobody can see. It picks up where it stopped when
   * they close it.
   */
  paused?: boolean;
  reducedMotion: boolean;
};

export function PerspectiveStage({
  works,
  active,
  onOpen,
  paused,
  reducedMotion,
}: GalleryStageProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  /* Not a width. The question is whether there is a pointer that can hover,
     because telling somebody on a phone to click something is telling them
     to do a thing their phone does not do. */
  const canHover = useMediaQuery("(hover: hover) and (pointer: fine)");

  /* Its own defaults are 230x320 in a 280 rail. Against a whole viewport
     that is a contact sheet, so the card is sized off the viewport instead
     and the 0.72 aspect it was drawn for is kept. */
  const card = useHeroSize(hostRef, { aspect: 230 / 320, fraction: 0.64, min: 240, max: 720 });

  /* Same-origin, and at a width the optimiser accepts. A cross-origin image
     would be fine here - these are plain <img> elements, not a texture - but
     one source for the photographs is one place to change them. */
  const shots = useMemo(
    () =>
      works.map((work) => ({
        slug: work.activity.slug,
        src: textureUrl(work.activity.image, TEXTURE_WIDTHS.large),
        alt: work.activity.alt,
      })),
    [works],
  );

  const bySrc = useMemo(() => new Map(shots.map((shot) => [shot.src, shot.slug])), [shots]);

  const onClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (!active) return;
      /* The hit stack, not `closest("img")`. A card is a stack of divs with
         the photograph underneath them, so the click lands on a wrapper and
         `closest` - which only ever walks upwards - never reaches the image.
         `elementsFromPoint` returns everything under the cursor, which is
         also the right answer when two cards overlap on the rail. */
      const image = document
        .elementsFromPoint(event.clientX, event.clientY)
        .find((node): node is HTMLImageElement => node instanceof HTMLImageElement);
      const slug = image ? bySrc.get(image.getAttribute("src") ?? "") : undefined;
      if (slug) onOpen(slug);
    },
    [active, bySrc, onOpen],
  );

  /* Nothing moves while a sheet is over the top, and nothing moves for
     somebody who has asked for less motion - which leaves them a rail they
     cannot walk, so the list stays their default and this is only what they
     get if they press GALLERY anyway. */
  const moving = !reducedMotion && !paused;

  return (
    <div
      ref={hostRef}
      className="life-gallery__stage"
      /* Scenery until the visitor has stepped in. `inert` rather than
         `aria-hidden` because the hint inside here is live text, and a
         hidden subtree you can still reach is worse than either. */
      inert={active ? undefined : true}
      onClick={onClick}
      role="group"
      aria-label="Life at Kharis: a moving rail of photographs. Select one to look closer, or switch to the list for every activity."
    >
      {/* Its own box. The dock below is a sibling and must keep its own
          height - see life-gallery.css. */}
      <div className="life-gallery__rail">
        <InfinitePerspective
          images={shots.map((shot) => ({ image: { src: shot.src }, alt: shot.alt }))}
          speed={260}
          autoplay={moving}
          pauseOnHover={false}
          perspective={1200}
          /* Off: the rail is already moving, and a second motion that answers
           the mouse made the whole field swim. */
          parallaxEnabled={false}
          parallaxAmount={2.5}
          disableParallaxOnMobile
          /* Measured off the page rather than typed in - see useHeroSize. */
          spacing={Math.round(card.width * 1.22)}
          cardWidth={card.width}
          cardHeight={card.height}
          railEdgeInset={0}
          railRotation={70}
          /* The page already has a background, and two themes to show through
           it. */
          backgroundColor="transparent"
          /* Still shapes the depth curve, which scale and opacity are now
           carrying on their own. */
          depthEffectIntensity={0.75}
          /* Blur and shadow are both off here and set once in CSS instead:
           animating either of them is what was making this stutter, and
           life-gallery.css has the measurements. */
          maxBlur={0}
          shadowIntensity={0}
          /* 0.38 by default. A little deeper now that the brightness ramp
           inside the filter has gone with it - this is what says "far
           away" in its place. */
          farOpacity={0.3}
          tunnelFadeLength={220}
          nearScale={1.08}
        />
      </div>

      {/* One line, in one corner, saying the one thing you would otherwise
          have to guess: that the photographs can be opened. */}
      <div className="life-gallery__dock">
        <p className="life-gallery__hint">
          {canHover ? "Click a photograph to look closer" : "Tap a photograph to look closer"}
        </p>
      </div>
    </div>
  );
}
