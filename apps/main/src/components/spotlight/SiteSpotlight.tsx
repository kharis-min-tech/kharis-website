import { SpotlightController } from "@/components/spotlight/SpotlightController";
import { fetchSpotlightCampaign } from "@/lib/spotlight-server";

/** Server component mounted in RootLayout so Spotlight state survives navigation cleanly. */
export async function SiteSpotlight() {
  const campaign = await fetchSpotlightCampaign();
  return <SpotlightController campaign={campaign} />;
}
