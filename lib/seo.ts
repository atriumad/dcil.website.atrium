import { instagramHref } from "@/data/locations";
import { DAY_NAMES, parseDays, parseRange } from "@/lib/hours";
import type { Location } from "@/lib/schemas";

/** The site's public address (the bare domain redirects here). */
export const SITE_URL = "https://www.donchuysmex.com";
const BRAND = "Don Chuy's Fresh Mex & Cantina";
const ORGANIZATION_ID = `${SITE_URL}/#organization`;

export const locationUrl = (location: Location) => `${SITE_URL}/locations/${location.slug}`;

/** "8725 Metcalf Ave, Overland Park, KS 66212" -> schema.org PostalAddress. */
function postalAddress(address: string) {
  const match = address.match(/^(.+), ([^,]+), ([A-Z]{2}) (\d{5})$/);
  if (!match) throw new Error(`Address is not "street, city, ST 00000": ${address}`);
  const [, streetAddress, addressLocality, addressRegion, postalCode] = match;
  return { "@type": "PostalAddress", streetAddress, addressLocality, addressRegion, postalCode, addressCountry: "US" };
}

/** Minutes after midnight -> "22:30", the 24-hour form Google reads. */
const clock24 = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export function buildLocationJsonLd(location: Location) {
  const instagram = instagramHref(location);

  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    "@id": `${locationUrl(location)}#restaurant`,
    name: BRAND,
    url: locationUrl(location),
    image: `${SITE_URL}/images/photos/table-spread.webp`,
    telephone: location.phone,
    servesCuisine: "Mexican",
    menu: `${SITE_URL}/menu`,
    address: postalAddress(location.address),
    openingHoursSpecification: location.hours.map((h) => {
      const { open, close } = parseRange(h.time);
      return {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: parseDays(h.days).map((day) => DAY_NAMES[day]),
        opens: clock24(open),
        closes: clock24(close),
      };
    }),
    ...(instagram ? { sameAs: [instagram] } : {}),
    parentOrganization: { "@type": "Organization", "@id": ORGANIZATION_ID, name: BRAND, url: `${SITE_URL}/` },
  };
}

/** Home page: the brand, its official site and logo, and every open restaurant. */
export function buildOrganizationJsonLd(locations: Location[]) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: BRAND,
    alternateName: "Don Chuy's",
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/apple-icon.png`,
    subOrganization: locations
      .filter((location) => !location.comingSoon)
      .map((location) => ({
        "@type": "Restaurant",
        "@id": `${locationUrl(location)}#restaurant`,
        name: BRAND,
        url: locationUrl(location),
        telephone: location.phone,
        address: postalAddress(location.address),
      })),
  };
}

export function locationMetaTitle(location: Location) {
  return `Mexican Restaurant in ${location.name} | Don Chuy's Fresh Mex & Cantina`;
}

export function locationMetaDescription(location: Location, signatureDish: string) {
  return `Visit Don Chuy's in ${location.name} for authentic, Josper-grilled Mexican food. Try our ${signatureDish} and order online for pickup.`;
}
