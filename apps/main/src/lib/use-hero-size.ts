/**
 * Card size for a component that wants one in pixels.
 *
 * Framer components take a fixed cardWidth and cardHeight, which is fine on
 * a canvas where the frame is a known size and wrong on a page where the
 * thing is the hero: it owns a whole viewport, and a 230px card in a
 * 1100px-tall section is a thumbnail in a field. So the size is measured off
 * the section rather than typed in, and the aspect the component was drawn
 * for is kept.
 *
 * Clamped at both ends - small enough that a short laptop window does not
 * get a card taller than it is, large enough that a tall monitor does not
 * get one so big the rail is a single photograph.
 */
"use client";

import { useEffect, useState, type RefObject } from "react";

export type HeroSize = {
  width: number;
  height: number;
  /**
   * False until the element has been measured once.
   *
   * Until then width and height are a guess, and a component that animates
   * between sizes will animate out of that guess and into the real one the
   * moment it lands - which reads as the thing stretching itself into place
   * on arrival. A caller that can be hurt by that waits for this.
   */
  measured: boolean;
};

export function useHeroSize(
  ref: RefObject<HTMLElement | null>,
  { aspect, fraction, min, max }: { aspect: number; fraction: number; min: number; max: number },
): HeroSize {
  const [height, setHeight] = useState(Math.round((min + max) / 2));
  const [measured, setMeasured] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const measure = () => {
      const box = node.getBoundingClientRect().height;
      if (!box) return;
      setHeight(Math.round(Math.min(max, Math.max(min, box * fraction))));
      setMeasured(true);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, fraction, min, max]);

  return { height, width: Math.round(height * aspect), measured };
}
