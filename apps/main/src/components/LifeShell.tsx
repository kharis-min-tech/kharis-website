"use client";

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const ease: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function LifeShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const reduce = useReducedMotion();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: reduce ? "auto" : "smooth" });
  }, [pathname, reduce]);

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        className="life-shell"
        /* A fade, and only a fade.
           These used to carry a y of 18 in and -14 out, so arriving at any
           Life page from elsewhere on the site slid the whole page up into
           place - and on the gallery that landed on top of a room already
           fading in behind it, which is two different arrivals at once and
           reads as a bounce. The room fades; so does everything over it. */
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={reduce ? undefined : { opacity: 0 }}
        transition={{ duration: reduce ? 0 : 0.42, ease }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
