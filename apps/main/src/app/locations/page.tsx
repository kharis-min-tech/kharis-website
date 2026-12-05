import type { Metadata } from "next";
import { listBranches, listBranchData } from "@/lib/branches";
import { branchDisplayName, sundayVenue } from "@/lib/branch-display";
import { LocationsClient } from "./LocationsClient";
import { countryPhotosFromStudio } from "@/lib/globe-country-media";
import { fetchSiteContents } from "@/lib/site-contents";

/** Always fetch live branch data from the API Worker (never bake an empty directory). */
export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Kharis Church Locations | Find a Branch Near You",
  description:
    "Every Kharis Church location with service times, addresses and contact details. Search by city or postcode and plan your visit this Sunday.",
  openGraph: {
    title: "Kharis Church Locations | Find a Branch Near You",
    description:
      "Every Kharis Church location with service times, addresses and contact details. Plan your visit this Sunday.",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default async function LocationsPage() {
  const [allItems, allPins, contents] = await Promise.all([
    listBranches(),
    listBranchData(),
    fetchSiteContents("kharis"),
  ]);
  const items = allItems.filter((b) => b.family !== "KP2");
  const kp2 = new Set(allItems.filter((b) => b.family === "KP2").map((b) => b.id));
  const full = allPins.filter((b) => !kp2.has(b.slug));
  // Send map coordinates and a photo, without duplicating full branch records.
  const pins = full.flatMap((branch) => {
    const venue = sundayVenue(branch);
    if (venue?.latitude == null || venue.longitude == null) return [];
    return [
      {
        slug: branch.slug,
        name: branchDisplayName(branch.name),
        lat: venue.latitude,
        lng: venue.longitude,
        country: venue.country,
        /* The branch's own photograph, from the Branches admin. A list of
           city landmarks used to win over it here; the globe groups by
           country now, so the landmark belongs on the country marker and
           the pin shows the branch. */
        photo: items.find((item) => item.id === branch.slug)?.photo || "",
        city: venue.city,
      },
    ];
  });
  return (
    <LocationsClient items={items} full={pins} countryPhotos={countryPhotosFromStudio(contents)} />
  );
}
