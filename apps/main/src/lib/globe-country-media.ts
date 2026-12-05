import { GLOBE_COUNTRY_PHOTOS } from "../../../../shared/globe-country-photos";
import { localImage } from "@/lib/local-image";
import { keyedSlot, type SiteContents } from "@/lib/site-contents";

/**
 * Content Studio's photograph per country, ready to hand to the globe.
 *
 * Server-only, and deliberately not in lib/globe-imagery.ts: that module is
 * imported by a client component, and site-contents drags Supabase into
 * whatever imports it.
 */
export function countryPhotosFromStudio(contents: SiteContents): Record<string, string> {
  const out: Record<string, string> = {};
  for (const entry of GLOBE_COUNTRY_PHOTOS) {
    const url = localImage(
      keyedSlot(contents, "locations", "countryPhotos", entry.country)?.url,
      "",
    );
    if (url) out[entry.country] = url;
  }
  return out;
}
