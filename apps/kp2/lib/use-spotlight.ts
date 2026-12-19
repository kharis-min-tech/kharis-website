"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  KP2_SPOTLIGHT_PRESETS,
  classifyRedirectUrl,
  isSpotlightActive,
  type SpotlightCampaign,
} from "@/lib/spotlight";

function readPreviewPreset(): SpotlightCampaign | null {
  if (process.env.NODE_ENV === "production") return null;
  try {
    const param = new URLSearchParams(window.location.search).get("spotlight")?.toLowerCase();
    if (param === "christmas") {
      return { ...KP2_SPOTLIGHT_PRESETS.christmas, isEnabled: true };
    }
    if (param === "nye" || param === "new-year" || param === "newyear") {
      return { ...KP2_SPOTLIGHT_PRESETS.nye, isEnabled: true };
    }
    if (param === "announcement" || param === "convention") {
      return { ...KP2_SPOTLIGHT_PRESETS.announcement, isEnabled: true };
    }
  } catch {
    return null;
  }
  return null;
}

export function useKp2Spotlight(campaign: SpotlightCampaign | null) {
  const router = useRouter();
  const [introDone, setIntroDone] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [previewCampaign, setPreviewCampaign] = useState<SpotlightCampaign | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setNow(new Date());
    setPreviewCampaign(readPreviewPreset());

    const checkIntro = () => {
      const state = document.documentElement.dataset.kpIntro;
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
      attributeFilter: ["data-kp-intro"],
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
        const stripped = target.href.startsWith("/kp2/")
          ? target.href.slice(4)
          : target.href === "/kp2"
            ? "/"
            : target.href;
        router.push(stripped);
      } else if (target.kind === "external") {
        window.open(target.href, "_blank", "noopener,noreferrer");
      }
    },
    [effectiveCampaign, router],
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
