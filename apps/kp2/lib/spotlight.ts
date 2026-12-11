import { KP2_SPOTLIGHT_PRESETS, type SpotlightCampaign } from "../../../shared/spotlight";

export * from "../../../shared/spotlight";

/**
 * Local fallback KP2 campaign used when NEXT_PUBLIC_KHARIS_API_URL is unset.
 * Switch between KP2_SPOTLIGHT_PRESETS.christmas / KP2_SPOTLIGHT_PRESETS.nye
 * or preview directly with ?spotlight=christmas or ?spotlight=nye.
 */
export const KP2_LOCAL_SPOTLIGHT_CAMPAIGN: SpotlightCampaign = {
  ...KP2_SPOTLIGHT_PRESETS.christmas,
};

export function resolveKp2SpotlightCampaign(
  remote: SpotlightCampaign | null,
  apiConfigured: boolean,
): SpotlightCampaign | null {
  if (remote) return remote;
  return apiConfigured ? null : KP2_LOCAL_SPOTLIGHT_CAMPAIGN;
}
