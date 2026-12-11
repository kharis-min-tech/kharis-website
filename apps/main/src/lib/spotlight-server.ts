import { kharisApiConfigured } from "@/lib/kharis-api";
import { fetchSiteContents } from "@/lib/site-contents";
import {
  LOCAL_SPOTLIGHT_CAMPAIGN,
  resolveSpotlightCampaign,
  type SpotlightCampaign,
} from "@/lib/spotlight";

/** Server-side reader for the active Spotlight campaign from site_contents_kharis. */
export async function fetchSpotlightCampaign(): Promise<SpotlightCampaign | null> {
  try {
    const contents = await fetchSiteContents("kharis");
    return resolveSpotlightCampaign(contents.spotlight, kharisApiConfigured);
  } catch {
    return kharisApiConfigured ? null : LOCAL_SPOTLIGHT_CAMPAIGN;
  }
}
