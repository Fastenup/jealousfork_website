// Server-side menu for crawlable pages. Same Square source and presentation rules as /api/menu.
import { SquareMenuSyncService } from "../squareMenuSync";
import { presentMenuItems } from "../menuConfig";
import { SITE, readSiteFile } from "./config";
import type { PhotoKey } from "./photos";

export interface PublicDish { id: string; name: string; description: string; price: number; photo?: PhotoKey; image?: string;
  /** What the ordering cart stores for this item (same name and price as /api/menu). */
  cart?: { name: string; price: number; options: boolean } }
export interface MenuSection { key: string; name: string; note?: string; dishes: PublicDish[] }

// Order and display names. Categories not listed still show, at the end.
const SECTIONS = SITE.menu.sections;
// Retired categories that still exist in the POS and are never shown.
const HIDDEN = new Set(SITE.menu.hidden);
const PHOTO_BY_DISH = SITE.menu.photoByDish;
// Typos carried in the POS catalog, corrected for display only.
const FIXES = SITE.menu.fixes.map(([from, to]) => [new RegExp(from, "g"), to] as const);

const clean = (s: string) =>
  FIXES.reduce((out, [from, to]) => out.replace(from, to), s || "")
    .replace(/\*/g, "").replace(/\s*[\u2013\u2014]\s*/g, ", ").replace(/\s+/g, " ").trim();
const title = (s: string) => clean(s).replace(/^./, (c) => c.toUpperCase());
const catKey = (name: string) => (name || "menu items").toLowerCase().replace(/,/g, "").replace(/\s+/g, " ").trim();

const SQUARE_IMAGE = /^https:\/\/items-images-production\.s3\.us-west-2\.amazonaws\.com\/files\/([0-9a-f]{40})\/(original\.(?:jpe?g|png|webp|gif))$/i;
/** The POS item photo, resized by our own /thumb route when it is a Square image. */
const thumb = (url?: string) => url?.replace(SQUARE_IMAGE, "/thumb/240/$1/$2") || undefined;

export function buildSections(items: Array<{ id: string; name: string; description?: string; price: number; category: string; imageUrl?: string; requiresChoice?: boolean; dietaryChoice?: boolean }>): MenuSection[] {
  const by = new Map<string, PublicDish[]>();
  for (const i of items) {
    let key = catKey(i.category);
    if (key === "items") key = "menu items";
    if (HIDDEN.has(key)) continue;
    const name = title(i.name);
    if (!by.has(key)) by.set(key, []);
    by.get(key)!.push({ id: i.id, name, description: clean(i.description || ""), price: i.price, photo: PHOTO_BY_DISH[name.toLowerCase()], image: thumb(i.imageUrl), cart: { name: i.name, price: i.price, options: !!(i.requiresChoice || i.dietaryChoice) } });
  }
  const order = Object.keys(SECTIONS);
  return Array.from(by.keys())
    .sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99))
    .map((key) => ({ key, name: SECTIONS[key] || title(key), dishes: by.get(key)! }));
}

// SquareMenuSyncService already caches 5 minutes and the catalog webhook clears it,
// so this layer only stops page views from waiting on it.
const TTL = 60 * 1000;
let cache: { at: number; sections: MenuSection[] } | null = null;
let inflight: Promise<void> | null = null;

type Item = Parameters<typeof buildSections>[0][number];

/** A static menu file is the same item list Square gives: { "items": [{ id, name, description, price, category }] }. */
function fileMenu(): MenuSection[] {
  const raw = SITE.menu.file ? readSiteFile(SITE.menu.file) : null;
  if (!raw) throw new Error(`Menu file missing for ${SITE.slug}`);
  return buildSections((JSON.parse(raw) as { items: Item[] }).items);
}
const staticSections = SITE.menu.source === "file" ? fileMenu() : null;

function refresh(): Promise<void> {
  inflight ??= (async () => {
    try {
      const sections = buildSections(presentMenuItems(await new SquareMenuSyncService().fetchSquareMenuItems()));
      if (sections.length) cache = { at: Date.now(), sections };
    } catch (error) {
      console.warn("Site menu refresh failed, keeping last good menu:", (error as Error).message);
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

/** Stale-while-revalidate: only the very first request ever waits on Square. */
export async function getSiteMenu(): Promise<MenuSection[]> {
  if (staticSections) return staticSections;
  if (!cache) await Promise.race([refresh(), new Promise((r) => setTimeout(r, 8000))]);
  else if (Date.now() - cache.at > TTL) void refresh();
  return cache?.sections ?? [];
}
