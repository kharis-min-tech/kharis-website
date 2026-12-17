"use client";

import { useCallback, useEffect, useState } from "react";
import {
  SPOTLIGHT_PRESETS,
  classifyRedirectUrl,
  isSpotlightActive,
  type SpotlightCampaign,
} from "@/lib/spotlight";
import { useSmoothRouter } from "@/lib/use-smooth-router";

function readPreviewPreset(): SpotlightCampaign | null {
  if (process.env.NODE_ENV === "production") return null;
  try {
    const param = new URLSearchParams(window.location.search).get("spotlight")?.toLowerCase();
    if (param === "christmas") {
      return { ...SPOTLIGHT_PRESETS.christmas, isEnabled: true };
    }
    if (param === "nye" || param === "new-year" || param === "newyear") {
      return { ...SPOTLIGHT_PRESETS.nye, isEnabled: true };
    }
    if (param === "announcement" || param === "convention") {
      return { ...SPOTLIGHT_PRESETS.announcement, isEnabled: true };
    }
  } catch {
    return null;
  }
  return null;
}

export interface UseSpotlightResult {
  activeCampaign: SpotlightCampaign | null;
  isActive: boolean;
  isOpen: boolean;
  showPill: boolean;
  dismiss: () => void;
  reopen: () => void;
  consumeAndNavigate: (overrideUrl?: string) => void;
}

export function useSpotlight(campaign: SpotlightCampaign | null): UseSpotlightResult {
  const { push } = useSmoothRouter();
  const [introDone, setIntroDone] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [previewCampaign, setPreviewCampaign] = useState<SpotlightCampaign | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setNow(new Date());
    setPreviewCampaign(readPreviewPreset());

    const checkIntro = () => {
      const state = document.documentElement.dataset.siteIntro;
      return state !== "pending" && state !== "playing";
    };

    if (checkIntro()) {
      setIntroDone(true);
      return;
    }

    const observer = new MutationObserver(() => {
      if (checkIntro()) {
        setIntroDone(true);
        observer.disconnect();
      }
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-site-intro"],
    });
    return () => observer.disconnect();
  }, []);

  const effectiveCampaign = previewCampaign ?? campaign;
  const campaignId = effectiveCampaign?.id.trim() ?? "";
  const isActive = Boolean(
    introDone &&
    now &&
    effectiveCampaign &&
    (previewCampaign ? true : isSpotlightActive(effectiveCampaign, now)),
  );

  useEffect(() => {
    if (!isActive || !campaignId) {
      setIsOpen(false);
      setDismissed(false);
      return;
    }

    setDismissed(false);
    setIsOpen(true);
  }, [isActive, campaignId]);

  const dismiss = useCallback(() => {
    setDismissed(true);
    setIsOpen(false);
  }, []);

  const reopen = useCallback(() => {
    if (!isActive) return;
    setIsOpen(true);
  }, [isActive]);

  const consumeAndNavigate = useCallback(
    (overrideUrl?: string) => {
      if (!effectiveCampaign) return;
      setDismissed(true);
      setIsOpen(false);

      const target = classifyRedirectUrl(overrideUrl ?? effectiveCampaign.redirectUrl);
      if (target.kind === "internal") {
        push(target.href);
      } else if (target.kind === "external") {
        window.open(target.href, "_blank", "noopener,noreferrer");
      }
    },
    [effectiveCampaign, push],
  );

  return {
    activeCampaign: effectiveCampaign,
    isActive,
    isOpen,
    showPill: isActive && dismissed && !isOpen,
    dismiss,
    reopen,
    consumeAndNavigate,
  };
}
