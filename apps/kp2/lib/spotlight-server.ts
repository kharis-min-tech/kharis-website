import { kharisApiConfigured } from "@/lib/kharis-api";
import { fetchSiteContents } from "@/lib/site-contents";
import {
  KP2_LOCAL_SPOTLIGHT_CAMPAIGN,
  resolveKp2SpotlightCampaign,
  type SpotlightCampaign,
} from "@/lib/spotlight";

/** Server-side reader for the active KP2 Spotlight campaign from site_contents_kp2. */
export async function fetchKp2SpotlightCampaign(): Promise<SpotlightCampaign | null> {
  try {
    const contents = await fetchSiteContents("kp2", false);
    return resolveKp2SpotlightCampaign(contents.spotlight, kharisApiConfigured);
  } catch {
    return kharisApiConfigured ? null : KP2_LOCAL_SPOTLIGHT_CAMPAIGN;
  }
}
