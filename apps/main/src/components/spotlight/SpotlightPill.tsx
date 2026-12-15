"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { SPOTLIGHT_THEME_STYLES } from "@/components/spotlight/spotlight-themes";
import type { SpotlightCampaign } from "@/lib/spotlight";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";

interface SpotlightPillProps {
  campaign: SpotlightCampaign;
  visible: boolean;
  onReopen: () => void;
}

export function SpotlightPill({ campaign, visible, onReopen }: SpotlightPillProps) {
  const reducedMotion = usePrefersReducedMotion();
  const themeStyle = SPOTLIGHT_THEME_STYLES[campaign.theme];

  return (
    <AnimatePresence>
      {visible ? (
        <motion.button
          key={campaign.id}
          type="button"
          onClick={onReopen}
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
          transition={{ duration: reducedMotion ? 0.05 : 0.2, ease: "easeOut" }}
          aria-label={`View Kharis Church Spotlight: ${campaign.title}`}
          style={{
            bottom: "max(1.25rem, env(safe-area-inset-bottom, 0px))",
            /* Offset 3.75rem from the left edge so it sits cleanly beside .floating-theme-toggle (3rem wide)
               and stays clear of .life-chat__fab on the bottom-right. */
            left: "calc(max(1.25rem, env(safe-area-inset-left, 0px)) + 3.75rem)",
            maxWidth: "calc(100vw - 9.25rem)",
          }}
          className={`fixed z-[1100] inline-flex h-12 cursor-pointer items-center gap-2 border px-3.5 text-xs font-bold tracking-tight text-white shadow-[0_12px_30px_rgba(12,6,24,0.38)] backdrop-blur-md transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffde59] ${themeStyle.pillClass}`}
        >
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${themeStyle.pillDotClass}`}
            aria-hidden
          />
          <span className="truncate">View Kharis Church Spotlight</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
        </motion.button>
      ) : null}
    </AnimatePresence>
  );
}
