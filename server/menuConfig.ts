// Ordering-menu presentation config. Square stays the source of truth for what exists,
// its price, image and availability; this file only trims non-menu catalog entries and
// curates upsells. Keep strings apostrophe-free.
import type { SquareMenuItem } from './squareMenuSync';

// Catalog entries that are sellable in Square but are not food or drink for online ordering.
const EXCLUDED_CATEGORIES = new Set(['shop jealous']);
// Retired Jealous Burger evening categories still exist in Square (old prices such as an $8.99 Classic Burger).
// Dropped here so /api/menu, the ordering app and the site never carry them.
const RETIRED_CATEGORIES = new Set(['apps', 'burgers', 'fries']);
const EXCLUDED_NAME_PATTERNS: RegExp[] = [
  /^\$/,                // internal price-adjust entries like "$EXTRA ..."
  /opening game/i,
  /apron/i,
  /t-?shirt/i,
  /round for kitchen/i,
  /pancake batter/i,
  /shot of shake/i,
  /^special \d+$/i,
];

// Curated fallback for the Popular row if Square order history is unavailable.
export const CURATED_POPULAR_NAMES = [
  'Chocolate Oreo Chip Pancake',
  'Peanut Butter Cup Pancake',
  'Hot Maple Flatbread',
  'Jesse James Burger',
  'Banana Walnut Pancake',
  'Lemon Curd and Blueberry Pancake',
];

// Add-on suggestions, in priority order (matched by lowercase display name).
export const UPSELL_NAMES = [
  'cafe con leche', 'cappuccino', 'orange juice', 'lemonade', 'side fries',
  'single bacon', 'scrambled eggs', 'apple juice', 'side fruit', 'scoop ice cream',
  'espresso custard', 'americano',
];

const FOOD_CATEGORIES = new Set([
  'award-winning pancakes', 'starters & shareable', 'sandwiches, buns, & bread',
  'sandwiches buns & bread', 'eggs', 'specials',
]);

export const normalizeCategory = (c: string) => (c || 'Menu Items').replace(/\s+/g, ' ').trim();

function tidyName(name: string): string {
  let n = name.trim().replace(/\s+/g, ' ');
  if (/^OJ$/i.test(n)) return 'Orange Juice';
  if (/^SD /i.test(n)) n = 'Side ' + n.slice(3);
  if (n.length > 3 && n === n.toUpperCase()) {
    n = n.toLowerCase().replace(/\b[a-z]/g, ch => ch.toUpperCase());
  }
  return n;
}

export function presentMenuItems(items: SquareMenuItem[]): SquareMenuItem[] {
  const seen = new Map<string, SquareMenuItem>();
  for (const raw of items) {
    const category = normalizeCategory(raw.category);
    if (EXCLUDED_CATEGORIES.has(category.toLowerCase()) || RETIRED_CATEGORIES.has(category.toLowerCase())) continue;
    if (EXCLUDED_NAME_PATTERNS.some(p => p.test(raw.name))) continue;
    if (!(raw.price > 0)) continue; // free sauces and zero-price entries clutter the menu
    const item = { ...raw, name: tidyName(raw.name), category };
    // Square holds a few duplicate entries (same name and price in two categories): keep one, prefer the one with a photo
    const key = `${item.name.toLowerCase()}|${item.price}`;
    const prev = seen.get(key);
    if (!prev || (!prev.imageUrl && item.imageUrl)) seen.set(key, item);
  }
  return Array.from(seen.values());
}

export function curatedPopularIds(items: SquareMenuItem[]): string[] {
  return CURATED_POPULAR_NAMES
    .map(n => items.find(i => i.name.toLowerCase() === n.toLowerCase())?.id)
    .filter((id): id is string => !!id);
}

export function upsellIds(items: SquareMenuItem[]): string[] {
  return UPSELL_NAMES
    .map(n => items.find(i => i.name.toLowerCase() === n)?.id)
    .filter((id): id is string => !!id);
}

// Top sellers from Square order history (last 45 days), food only, mapped from variation to item.
let popularCache: { ids: string[]; ts: number } | null = null;
const POPULAR_TTL_MS = 6 * 60 * 60 * 1000;

export async function popularIds(items: SquareMenuItem[]): Promise<{ ids: string[]; source: 'orders' | 'curated' }> {
  if (popularCache && Date.now() - popularCache.ts < POPULAR_TTL_MS) {
    const live = popularCache.ids.filter(id => items.some(i => i.id === id));
    if (live.length >= 4) return { ids: live.slice(0, 6), source: 'orders' };
  }
  try {
    const token = process.env.SQUARE_ACCESS_TOKEN;
    const loc = process.env.SQUARE_LOCATION_ID;
    if (!token || !loc) throw new Error('missing Square config');
    const base = token.startsWith('sandbox') ? 'https://connect.squareupsandbox.com' : 'https://connect.squareup.com';
    const start = new Date(Date.now() - 45 * 86400000).toISOString();
    const variationToItem = new Map<string, string>();
    items.forEach(i => (i.variations || []).forEach((v: any) => variationToItem.set(v.id, i.id)));
    const counts = new Map<string, number>();
    let cursor: string | undefined;
    for (let page = 0; page < 4; page++) {
      const res = await fetch(`${base}/v2/orders/search`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Square-Version': '2024-06-04', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location_ids: [loc], limit: 500, cursor,
          query: { filter: { state_filter: { states: ['COMPLETED'] }, date_time_filter: { created_at: { start_at: start } } } }
        })
      });
      if (!res.ok) throw new Error(`orders ${res.status}`);
      const data: any = await res.json();
      for (const o of data.orders || []) for (const l of o.line_items || []) {
        const id = variationToItem.get(l.catalog_object_id);
        if (id) counts.set(id, (counts.get(id) || 0) + (parseFloat(l.quantity) || 1));
      }
      cursor = data.cursor;
      if (!cursor) break;
    }
    const byId = new Map(items.map(i => [i.id, i]));
    const ids = Array.from(counts.entries())
      .filter(([id]) => { const it = byId.get(id)!; return !!it.imageUrl && it.price >= 8 && !/special/i.test(it.name) && FOOD_CATEGORIES.has(normalizeCategory(it.category).toLowerCase()); })
      .sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id]) => id);
    if (ids.length < 4) throw new Error('not enough order history');
    popularCache = { ids, ts: Date.now() };
    return { ids, source: 'orders' };
  } catch (e) {
    console.log('Popular items: using curated list:', (e as Error).message);
    return { ids: curatedPopularIds(items), source: 'curated' };
  }
}
