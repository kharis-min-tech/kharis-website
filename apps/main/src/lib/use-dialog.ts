"use client";

import { lockPageScroll } from "../../../../shared/lock-page-scroll";
import { useLayoutEffect, useRef, type RefObject } from "react";

/** Keep keyboard focus inside an open dialog and return it to its trigger on close. */
export function useDialog(
  open: boolean,
  onClose: () => void,
  triggerRef?: RefObject<HTMLElement | null>,
) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useLayoutEffect(() => {
    if (!open) return;
    const trigger = triggerRef?.current ?? (document.activeElement as HTMLElement | null);
    const unlockScroll = lockPageScroll();
    const controls = () =>
      [
        ...(ref.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]',
        ) ?? []),
      ].filter((el) => el.getClientRects().length > 0);
    const focusFirst = () => (controls()[0] ?? ref.current)?.focus();
    focusFirst();
    const focusFrame = window.requestAnimationFrame(() => {
      if (!ref.current?.contains(document.activeElement)) focusFirst();
    });
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close.current();
      }
      if (event.key === "Tab") {
        const items = controls();
        event.preventDefault();
        if (!items.length) {
          ref.current?.focus();
          return;
        }

        // Safari's system keyboard setting can skip links during native Tab navigation.
        const index = items.findIndex((item) => item === document.activeElement);
        const next =
          index === -1
            ? event.shiftKey
              ? items.length - 1
              : 0
            : (index + (event.shiftKey ? -1 : 1) + items.length) % items.length;
        items[next]?.focus();
      }
    };
    window.addEventListener("keydown", keydown, true);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      unlockScroll();
      window.removeEventListener("keydown", keydown, true);
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [open, triggerRef]);
  return ref;
}
