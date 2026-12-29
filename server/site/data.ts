/**
 * Business facts derived from the site config. Prices are never typed into copy: they come from the menu (menu.ts).
 * Copy rules: no asterisks, no em dashes, nothing we cannot show proof for.
 */
import { formatTime, type DayHours } from "../../shared/defaultHours";
import { SITE } from "./config";
import type { Location } from "./schema";

export const LOCATIONS = SITE.locations;
export const PRIMARY = SITE.locations[0];
export const addressLine = (l: Location = PRIMARY) => `${l.address.street}, ${l.address.city}, ${l.address.region} ${l.address.zip}`;

export const BIZ = {
  name: SITE.name,
  origin: SITE.origin,
  phone: PRIMARY.phone,
  phoneDisplay: PRIMARY.phoneDisplay,
  ...PRIMARY.address,
  maps: PRIMARY.maps,
};

export const KIAN = SITE.kian
  ? {
      slug: SITE.kian.slug,
      flow: SITE.kian.flow,
      page: `https://app.kian.kaiviu.com/r/${SITE.kian.slug}`,
      action: `https://app.kian.kaiviu.com/r/${SITE.kian.slug}${SITE.kian.flow === "waitlist" ? "/waitlist" : ""}`,
    }
  : null;

export const ADDRESS_LINE = addressLine();
export const HOURS: DayHours[] = PRIMARY.hours;

/** Consecutive open days with the same times. */
const groups = (hours: DayHours[]) => hours.reduce<{ from: string; to: string; opens: string; closes: string; i: number }[]>((acc, d, i) => {
  if (d.isClosed || !d.opens || !d.closes) return acc;
  const last = acc[acc.length - 1];
  if (last && last.i === i - 1 && last.opens === d.opens && last.closes === d.closes) Object.assign(last, { to: d.dayOfWeek, i });
  else acc.push({ from: d.dayOfWeek, to: d.dayOfWeek, opens: d.opens, closes: d.closes, i });
  return acc;
}, []);
const closedDays = (hours: DayHours[]) => hours.filter((d) => d.isClosed).map((d) => d.dayOfWeek);
const span = (from: string, to: string, n: number) => (from === to ? from.slice(0, n) : `${from.slice(0, n)} to ${to.slice(0, n)}`);
const bare = (t: string) => formatTime(t).replace(/ (AM|PM)$/, "");

export const hoursSentence = (hours: DayHours[] = HOURS) => [
  ...groups(hours).map((g) => `${span(g.from, g.to, 9)} ${formatTime(g.opens)} to ${formatTime(g.closes)}`),
  ...(closedDays(hours).length ? [`closed ${closedDays(hours).join(" and ")}`] : []),
].join(", ");
export const HOURS_SENTENCE = hoursSentence();

export const hoursShort = (sep: string, hours: DayHours[] = HOURS) => [
  ...groups(hours).map((g) => `${span(g.from, g.to, 3)} ${bare(g.opens)} to ${bare(g.closes)}`),
  ...(closedDays(hours).length ? [`${closedDays(hours).map((d) => d.slice(0, 3)).join(" and ")} closed`] : []),
].join(sep);

export function todayName(now = new Date()): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: SITE.timezone, weekday: "long" }).format(now);
}

export function openStatus(now = new Date(), hours: DayHours[] = HOURS): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: SITE.timezone, weekday: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || "";
  const time = `${get("hour")}:${get("minute")}`;
  const i = hours.findIndex((d) => d.dayOfWeek === get("weekday"));
  const today = hours[i];
  if (today && !today.isClosed && today.opens && today.closes) {
    if (time < today.opens) return `Opens today at ${formatTime(today.opens)}`;
    if (time < today.closes) return `Open now until ${formatTime(today.closes)}`;
  }
  for (let step = 1; step <= 7; step++) {
    const next = hours[(i + step) % 7];
    if (!next.isClosed) return `Closed now. Opens ${step === 1 ? "tomorrow" : next.dayOfWeek} at ${formatTime(next.opens)}`;
  }
  return "Closed now";
}

export interface Area { slug: string; name: string; indexed: boolean; route?: string }

// Only neighbours with real directions of their own are indexed. The rest stay reachable but noindex.
export const AREAS: Area[] = (SITE.sections.areas ? SITE.areas.names : []).map((name) => {
  const slug = name.toLowerCase().replace(/\s+/g, "-");
  return { slug, name, indexed: slug in SITE.areas.routes, route: SITE.areas.routes[slug] };
});
