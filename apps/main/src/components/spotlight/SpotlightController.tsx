"use client";

import { SpotlightModal } from "@/components/spotlight/SpotlightModal";
import { SpotlightPill } from "@/components/spotlight/SpotlightPill";
import type { SpotlightCampaign } from "@/lib/spotlight";
import { useSpotlight } from "@/lib/use-spotlight";

export function SpotlightController({ campaign }: { campaign: SpotlightCampaign | null }) {
  const { activeCampaign, isActive, isOpen, showPill, dismiss, reopen, consumeAndNavigate } =
    useSpotlight(campaign);

  if (!activeCampaign || !isActive) return null;

  return (
    <>
      <SpotlightModal
        campaign={activeCampaign}
        open={isOpen}
        onDismiss={dismiss}
        onAction={consumeAndNavigate}
      />
      <SpotlightPill campaign={activeCampaign} visible={showPill} onReopen={reopen} />
    </>
  );
}
