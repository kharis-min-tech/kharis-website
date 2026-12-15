"use client";

import { KpSpotlightModal } from "@/components/spotlight/KpSpotlightModal";
import { KpSpotlightPill } from "@/components/spotlight/KpSpotlightPill";
import type { SpotlightCampaign } from "@/lib/spotlight";
import { useKp2Spotlight } from "@/lib/use-spotlight";

export function KpSpotlightController({ campaign }: { campaign: SpotlightCampaign | null }) {
  const { activeCampaign, isActive, isOpen, showPill, dismiss, reopen, consumeAndNavigate } =
    useKp2Spotlight(campaign);

  if (!activeCampaign || !isActive) return null;

  return (
    <>
      <KpSpotlightModal
        campaign={activeCampaign}
        open={isOpen}
        onDismiss={dismiss}
        onAction={consumeAndNavigate}
      />
      <KpSpotlightPill campaign={activeCampaign} visible={showPill} onReopen={reopen} />
    </>
  );
}
