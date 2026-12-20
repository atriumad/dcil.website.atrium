import type { MetadataRoute } from "next";
import { locations } from "@/data/locations";
import { locationUrl, SITE_URL } from "@/lib/seo";

const pages = ["/", "/menu", "/menu/drinks", "/happy-hour", "/locations", "/catering", "/about", "/contact"];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...pages.map((path) => ({ url: `${SITE_URL}${path}` })),
    ...locations.filter((location) => !location.comingSoon).map((location) => ({ url: locationUrl(location) })),
  ];
}
