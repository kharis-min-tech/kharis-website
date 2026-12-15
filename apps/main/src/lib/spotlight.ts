import { SPOTLIGHT_PRESETS, type SpotlightCampaign } from "../../../../shared/spotlight";

export * from "../../../../shared/spotlight";

/**
 * Local fallback campaign used when NEXT_PUBLIC_KHARIS_API_URL is unset
 * (local development and fixture previews). Toggle `isEnabled: true | false`
 * or swap to `SPOTLIGHT_PRESETS.nye` / `SPOTLIGHT_PRESETS.announcement` to
 * test different modes without needing a live Content Studio connection.
 */
export const LOCAL_SPOTLIGHT_CAMPAIGN: SpotlightCampaign = {
  ...SPOTLIGHT_PRESETS.christmas,
};

export function resolveSpotlightCampaign(
  remote: SpotlightCampaign | null,
  apiConfigured: boolean,
): SpotlightCampaign | null {
  if (remote) return remote;
  return apiConfigured ? null : LOCAL_SPOTLIGHT_CAMPAIGN;
}
