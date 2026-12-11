"use client";

import { AnimatePresence, motion } from "framer-motion";
import { KP2_SPOTLIGHT_THEMES } from "@/components/spotlight/kp2-spotlight-themes";
import type { SpotlightCampaign } from "@/lib/spotlight";

interface KpSpotlightPillProps {
  campaign: SpotlightCampaign;
  visible: boolean;
  onReopen: () => void;
}

export function KpSpotlightPill({ campaign, visible, onReopen }: KpSpotlightPillProps) {
  const style = KP2_SPOTLIGHT_THEMES[campaign.theme];

  return (
    <AnimatePresence>
      {visible ? (
        <motion.button
          key={campaign.id}
          type="button"
          onClick={onReopen}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          aria-label={`View KP2 Spotlight: ${campaign.title}`}
          style={{ fontFamily: "var(--font-space), monospace" }}
          className={`fixed bottom-5 left-[4.75rem] z-[1000] inline-flex max-w-[calc(100vw-9.75rem)] cursor-pointer items-center gap-2 px-3.5 py-3 text-xs font-bold uppercase tracking-wider transition md:left-[8.75rem] md:max-w-[calc(100vw-14rem)] ${style.pillClass}`}
        >
          <span className={`h-2 w-2 shrink-0 rounded-full ${style.pillDotClass}`} aria-hidden />
          <span className="truncate">View KP2 Spotlight</span>
        </motion.button>
      ) : null}
    </AnimatePresence>
  );
}
