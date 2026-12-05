import { GLOBE_COUNTRY_PHOTOS } from "../../../../shared/globe-country-photos";

export type { CountryPhoto } from "../../../../shared/globe-country-photos";
export { GLOBE_COUNTRY_PHOTOS };

/**
 * The photograph on each country marker on the /locations globe.
 *
 * Keyed on the country name the branch data carries, because that is what
 * the globe groups by - the key and the marker are the same thing, so a
 * country gaining or losing branches cannot shift anybody's picture.
 *
 * `studio` is Content Studio's slots, resolved on the server and handed down
 * as a prop. Falls back to whichever branch in that country has a
 * photograph, which is what a country with no curated entry has always got.
 *
 * Nothing server-side may be imported here: AtomicGlobeBranches is a client
 * component and calls this, so a reach into lib/site-contents pulls Supabase
 * - and node:tls under it - into the browser bundle, which fails the build.
 * The Studio lookup lives in lib/globe-country-media.ts for that reason.
 */
export function globeCountryPhoto(
  country: string,
  branchPhotos: readonly (string | undefined)[] = [],
  studio: Readonly<Record<string, string>> = {},
): string | undefined {
  const curated = GLOBE_COUNTRY_PHOTOS.find((entry) => entry.country === country);
  return studio[country] || curated?.photo || branchPhotos.find(Boolean);
}
