/**
 * One photograph per country, shown on the globe's country marker card at
 * /locations.
 *
 * Shared because Content Studio seeds its slots from this list, keyed on the
 * country name the branch data carries - which is what the globe groups by,
 * so the key is the same thing the marker is.
 *
 * There used to be sixteen more of these, one per city, feeding the globe's
 * per-branch pins. The globe groups by country now, and a branch already
 * carries its own photograph from the Branches admin, so the city list was
 * doing nothing the branch data could not. These three are what remains.
 *
 * ATTRIBUTION
 * -----------
 * All three are Wikimedia Commons photographs under CC licences that require
 * the author be credited. Nothing on the site renders `author` or `license`
 * today, which is a compliance gap rather than a decision - it is recorded
 * here so whoever closes it has the details to hand. An editor who replaces
 * one of these in Studio supplies a photograph with no credit attached, and
 * the fields below stop describing what is on the page.
 */
export type CountryPhoto = {
  /** Country name exactly as the branch data spells it: this is the key. */
  country: string;
  photo: string;
  author: string;
  source: string;
  license: string;
  licenseUrl: string;
};

export const GLOBE_COUNTRY_PHOTOS: readonly CountryPhoto[] = [
  {
    country: "United Kingdom",
    photo:
      "https://images.kharis.org/site-images/main/90ddc7f4eb11a95a/globe/london-tower-bridge.webp",
    author: "Diliff",
    source: "https://commons.wikimedia.org/wiki/File:Tower_Bridge_London_Feb_2006.jpg",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0",
  },
  {
    country: "Ghana",
    photo:
      "https://images.kharis.org/site-images/main/0c0031656910b735/globe/accra-independence-arch.webp",
    author: "George Appiah",
    source: "https://commons.wikimedia.org/wiki/File:Independence_Arch_-_Accra,_Ghana2.jpg",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
  },
  {
    country: "Sierra Leone",
    photo:
      "https://images.kharis.org/site-images/main/f7a0b56e18f54965/globe/freetown-harbour.webp",
    author: "David Hond",
    source: "https://commons.wikimedia.org/wiki/File:Freetown-aerialview.jpg",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
  },
];
