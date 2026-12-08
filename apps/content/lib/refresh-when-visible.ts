"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * A list in Content Studio is fetched when the screen mounts and after that
 * screen's own saves. Nothing else tells it the rows have moved on, so a tab
 * left open in the background shows what was true when it loaded, forever.
 *
 * That is not only a display problem. The editor fills its form from the row in
 * that list, and saving writes every field back, so editing from a stale list
 * is how one person silently undoes another's change. Reloading when the tab
 * comes back to the front closes most of that window at no cost.
 */

/** Rapid tab switching should not mean a fetch per switch. */
export const REFRESH_GAP_MS = 15_000;

/** Whether a tab coming to the front has been away long enough to be worth a reload. */
export function dueForRefresh(lastRefreshedAt: number, now: number, gap = REFRESH_GAP_MS) {
  return now - lastRefreshedAt >= gap;
}

/**
 * Calls `refresh` when the tab becomes visible again, no more than once per
 * {@link REFRESH_GAP_MS}.
 *
 * `enabled` is how a screen opts out while a form is open: reloading underneath
 * someone who is halfway through typing would throw their work away, which is a
 * worse failure than the stale list this is here to fix.
 */
export function useRefreshWhenVisible(refresh: () => void, enabled = true) {
  const lastRefreshedAt = useRef(Date.now());
  const latest = useRef(refresh);
  latest.current = refresh;

  /** Screens call this after their own fetch so it does not count as time away. */
  const markRefreshed = useCallback(() => {
    lastRefreshedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (!enabled) return;
    function maybeRefresh() {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (!dueForRefresh(lastRefreshedAt.current, now)) return;
      lastRefreshedAt.current = now;
      latest.current();
    }
    document.addEventListener("visibilitychange", maybeRefresh);
    window.addEventListener("focus", maybeRefresh);
    return () => {
      document.removeEventListener("visibilitychange", maybeRefresh);
      window.removeEventListener("focus", maybeRefresh);
    };
  }, [enabled]);

  return markRefreshed;
}
