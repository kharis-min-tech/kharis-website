import { KpSpotlightController } from "@/components/spotlight/KpSpotlightController";
import { fetchKp2SpotlightCampaign } from "@/lib/spotlight-server";

export async function KpSiteSpotlight() {
  const campaign = await fetchKp2SpotlightCampaign();
  return <KpSpotlightController campaign={campaign} />;
}
