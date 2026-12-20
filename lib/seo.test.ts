import { existsSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { buildLocationJsonLd, buildOrganizationJsonLd, SITE_URL } from "./seo";
import { locations } from "@/data/locations";
import sitemap from "@/app/sitemap";

const bySlug = (slug: string) => buildLocationJsonLd(locations.find((l) => l.slug === slug)!);

describe("buildLocationJsonLd", () => {
  it("splits the address into street, city, state and ZIP", () => {
    expect(bySlug("johnson-city-tn").address).toEqual({
      "@type": "PostalAddress",
      streetAddress: "3101 W Market St #101",
      addressLocality: "Johnson City",
      addressRegion: "TN",
      postalCode: "37604",
      addressCountry: "US",
    });
  });

  it("writes hours as full day names and 24-hour times", () => {
    const [first] = bySlug("overland-park-ks").openingHoursSpecification;
    expect(first).toMatchObject({ dayOfWeek: ["Monday", "Tuesday", "Thursday"], opens: "11:00", closes: "22:00" });
  });

  it.each(locations.filter((l) => !l.comingSoon))("covers all seven days once for $name", (location) => {
    const { openingHoursSpecification, telephone } = buildLocationJsonLd(location);
    const days = openingHoursSpecification.flatMap((h) => h.dayOfWeek);
    expect(days).toHaveLength(7);
    expect(new Set(days).size).toBe(7);
    for (const h of openingHoursSpecification) expect(`${h.opens} ${h.closes}`).toMatch(/^\d\d:\d\d \d\d:\d\d$/);
    expect(telephone).toBe(location.phone);
  });
});

describe("buildOrganizationJsonLd", () => {
  it("links the brand to every open restaurant", () => {
    expect(buildOrganizationJsonLd(locations).subOrganization.map((r) => r["@id"])).toEqual(
      locations.filter((l) => !l.comingSoon).map((l) => buildLocationJsonLd(l)["@id"]),
    );
  });
});

describe("sitemap", () => {
  it("lists only pages that exist", () => {
    for (const { url } of sitemap()) {
      const path = url.slice(SITE_URL.length).replace(/\/$/, "").replace(/^\/locations\/.+$/, "/locations/[slug]");
      expect(existsSync(`app${path}/page.tsx`), url).toBe(true);
    }
  });
});
