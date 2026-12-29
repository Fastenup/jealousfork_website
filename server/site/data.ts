/**
 * Kian Sites content file for Jealous Fork. Business facts, page copy and FAQ.
 * Prices are never typed here: they come from the live Square menu (menu.ts).
 * Copy rules: no asterisks, no em dashes, nothing we cannot show proof for.
 */
import { DEFAULT_HOURS, formatTime, type DayHours } from "../../shared/defaultHours";

/** Kian links. Shown only when KIAN_EMBED=on (preview until Henrik approves it for live). */
export const KIAN = {
  waitlist: "https://app.kian.kaiviu.com/r/jealous-fork/waitlist",
  page: "https://app.kian.kaiviu.com/r/jealous-fork",
  embed: "https://app.kian.kaiviu.com/embed.js",
  slug: "jealous-fork",
} as const;

export const BIZ = {
  name: "Jealous Fork",
  origin: "https://www.jealousfork.com",
  phone: "+1-305-699-1430",
  phoneDisplay: "(305) 699-1430",
  street: "14417 SW 42nd St",
  city: "Miami",
  region: "FL",
  zip: "33175",
  lat: 25.7287,
  lng: -80.428,
  priceRange: "$$",
  maps: "https://www.google.com/maps/dir/?api=1&destination=Jealous+Fork%2C+14417+SW+42nd+St%2C+Miami%2C+FL+33175",
  resy: "https://resy.com/cities/miami-fl/venues/jealous-fork",
  instagram: "https://www.instagram.com/jealousfork/",
  facebook: "https://www.facebook.com/JealousEats/",
  sameAs: [
    "https://www.yelp.com/biz/jealous-fork-miami",
    "https://www.tripadvisor.com/Restaurant_Review-g34438-d19668618-Reviews-Jealous_Fork-Miami_Florida.html",
    "https://www.facebook.com/JealousEats/",
    "https://www.instagram.com/jealousfork/",
  ],
} as const;

export const ADDRESS_LINE = `${BIZ.street}, ${BIZ.city}, ${BIZ.region} ${BIZ.zip}`;
export const HOURS: DayHours[] = DEFAULT_HOURS.regular;
export const HOURS_SENTENCE = "Tuesday to Thursday 9 AM to 2 PM, Friday to Sunday 9 AM to 3 PM, closed Monday";

// Shown as printed on the Travel + Leisure 2023 laurel in the brand library (Henrik approved, 2026-12-28).
export const AWARD = { by: "Travel + Leisure", year: "2023", line: "5th Best Pancake Restaurant in America" } as const;

export function todayName(now = new Date()): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "long" }).format(now);
}

export function openStatus(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", weekday: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || "";
  const time = `${get("hour")}:${get("minute")}`;
  const i = HOURS.findIndex((d) => d.dayOfWeek === get("weekday"));
  const today = HOURS[i];
  if (today && !today.isClosed && today.opens && today.closes) {
    if (time < today.opens) return `Opens today at ${formatTime(today.opens)}`;
    if (time < today.closes) return `Open now until ${formatTime(today.closes)}`;
  }
  for (let step = 1; step <= 7; step++) {
    const next = HOURS[(i + step) % 7];
    if (!next.isClosed) return `Closed now. Opens ${step === 1 ? "tomorrow" : next.dayOfWeek} at ${formatTime(next.opens)}`;
  }
  return "Closed now";
}

export interface Area { slug: string; name: string; indexed: boolean; route?: string }

// Only neighbours with real directions of their own are indexed. The rest stay reachable but noindex.
const ROUTES: Record<string, string> = {
  kendall: "From central Kendall, head toward Bird Road (SW 40th St). Drivers coming by the Turnpike can use the Bird Road exit and continue west. Jealous Fork is one block south of Bird Road, at 14417 SW 42nd St.",
  "west-kendall": "From West Kendall, drive north on SW 147th Ave or SW 137th Ave toward Bird Road (SW 40th St). Jealous Fork is at 14417 SW 42nd St, one block south of Bird Road and between those two avenues.",
  "kendale-lakes": "From Kendale Lakes, drive north on SW 137th Ave toward Bird Road (SW 40th St), then head west. Jealous Fork is at 14417 SW 42nd St, one block south of Bird Road.",
  tamiami: "From the Tamiami area, come south on SW 137th Ave or SW 147th Ave to Bird Road (SW 40th St). Jealous Fork is between the two, one block south of Bird Road at 14417 SW 42nd St.",
};
const AREA_NAMES = ["Kendall", "West Kendall", "Edgewater", "Midtown Miami", "Wynwood", "Design District", "Upper East Side", "Downtown Miami", "Brickell", "South Beach", "Aventura", "Coral Gables", "Coconut Grove", "Little Havana", "Kendale Lakes", "Tamiami", "Westwood Lakes", "Olympia Heights", "Westchester", "Sunset", "Fontainebleau", "Sweetwater", "Doral", "The Hammocks", "The Crossings", "Dadeland", "Hialeah", "Flagami", "Miami Lakes", "Town and Country", "South Miami", "Pinecrest", "Cutler Bay"];

export const AREAS: Area[] = AREA_NAMES.map((name) => {
  const slug = name.toLowerCase().replace(/\s+/g, "-");
  return { slug, name, indexed: slug in ROUTES, route: ROUTES[slug] };
});
