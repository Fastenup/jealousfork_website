// Server-side menu for crawlable pages. Same Square source and presentation rules as /api/menu.
import { SquareMenuSyncService } from "../squareMenuSync";
import { presentMenuItems } from "../menuConfig";
import type { PhotoKey } from "./photos";

export interface PublicDish { id: string; name: string; description: string; price: number; photo?: PhotoKey }
export interface MenuSection { key: string; name: string; note?: string; dishes: PublicDish[] }

// Order and display names. Square categories not listed still show, at the end.
const SECTIONS: Record<string, string> = {
  "award-winning pancakes": "Pancakes",
  "starters & shareable": "Starters and Shareable",
  "eggs": "Eggs",
  "sandwiches buns & bread": "Sandwiches, Buns and Bread",
  "specials": "Specials",
  "sides": "Sides",
  "dessert": "Dessert",
  "hot & cold n/a bev": "Coffee and Drinks",
  "virgin cocktails": "Virgin Cocktails",
  "cocktails": "Cocktails",
  "pilsner lager & misc": "Beer",
  "ipa": "IPA",
  "ale": "Ales",
  "porter & stout": "Porter and Stout",
  "wit weiss & wheat": "Wheat Beer",
  "sparkling & white wine": "Sparkling and White Wine",
  "red wine": "Red Wine",
  "soda & water": "Soda and Water",
  "menu items": "More",
};
// Retired evening concept categories still exist in Square and are never shown.
const HIDDEN = new Set(["apps", "burgers", "fries"]);

const PHOTO_BY_DISH: Record<string, PhotoKey> = {
  "lemon curd and blueberry pancake": "blueberry",
  "chocolate oreo chip pancake": "oreo",
  "banana walnut pancake": "banana",
  "brunch and still hungover pancake": "tiramisu",
  "strawberry cheesecake pancake": "strawberry",
  "to die for traditional pancake": "classic",
  "viking telle pancake": "salmon",
  "chicken thigh high pancake": "chicken",
  "pan perdu (french toast)": "frenchtoast",
  "steak sandwich": "steak",
  "the classic burger": "burger",
  "the breakfast sandwich": "breakfastsandwich",
  "bacon spindle": "bacon",
  "smoked burrata": "burrata",
  "scrambled eggs": "eggs",
};

// Typos carried in the Square catalog, corrected for display only.
const clean = (s: string) =>
  (s || "")
    .replace(/Sandwhich/g, "Sandwich").replace(/Holliday/g, "Holiday").replace(/Matcha Late\b/g, "Matcha Latte")
    .replace(/\*/g, "").replace(/\s*[\u2013\u2014]\s*/g, ", ").replace(/\s+/g, " ").trim();
const title = (s: string) => clean(s).replace(/^./, (c) => c.toUpperCase());
const catKey = (name: string) => (name || "menu items").toLowerCase().replace(/,/g, "").replace(/\s+/g, " ").trim();

export function buildSections(items: Array<{ id: string; name: string; description?: string; price: number; category: string }>): MenuSection[] {
  const by = new Map<string, PublicDish[]>();
  for (const i of items) {
    let key = catKey(i.category);
    if (key === "items") key = "menu items";
    if (HIDDEN.has(key)) continue;
    const name = title(i.name);
    if (!by.has(key)) by.set(key, []);
    by.get(key)!.push({ id: i.id, name, description: clean(i.description || ""), price: i.price, photo: PHOTO_BY_DISH[name.toLowerCase()] });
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
  if (!cache) await Promise.race([refresh(), new Promise((r) => setTimeout(r, 8000))]);
  else if (Date.now() - cache.at > TTL) void refresh();
  return cache?.sections ?? [];
}
