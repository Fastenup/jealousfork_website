// Loads the restaurant picked by SITE_CONFIG (default jealous-fork) and checks it on boot.
import fs from "fs";
import path from "path";
import { siteSchema, type Site } from "./schema";

export const SITE_SLUG = process.env.SITE_CONFIG || "jealous-fork";
if (!/^[a-z0-9-]+$/.test(SITE_SLUG)) throw new Error(`SITE_CONFIG must be a folder name under sites/, got "${SITE_SLUG}"`);
export const SITE_DIR = path.resolve(process.cwd(), "sites", SITE_SLUG);

export const readSiteFile = (name: string): string | null => {
  const file = path.join(SITE_DIR, name);
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
};

function load(): Site {
  const raw = readSiteFile("site.json");
  if (raw === null) throw new Error(`No sites/${SITE_SLUG}/site.json`);
  const parsed = siteSchema.safeParse(JSON.parse(raw));
  if (!parsed.success) throw new Error(`sites/${SITE_SLUG}/site.json: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
  const site = parsed.data;
  // Every photo key the copy points at must exist, so a typo fails at boot and not on a page.
  const used: string[] = [];
  const walk = (node: unknown, key = "") => {
    if (Array.isArray(node)) return node.forEach((n) => walk(n, key));
    if (node && typeof node === "object") return Object.entries(node).forEach(([k, v]) => walk(v, key === "photoByDish" ? key : k));
    if (typeof node !== "string") return;
    if (["photo", "heroTall", "heroWide", "stripExtra", "photoByDish"].includes(key)) used.push(node);
    for (const m of Array.from(node.matchAll(/\{pic:([^}]+)\}/g))) used.push(m[1]);
  };
  walk({ ...site, photos: undefined });
  // Category pages must name a real place. There is no "in town" fallback.
  const places = [site.locations[0].area, site.locations[0].address.city].map((p) => p.toLowerCase());
  for (const c of site.categories) {
    for (const [field, value] of [["title", c.title], ["h1", c.h1.replace(/<[^>]+>/g, "")]]) {
      if (!places.some((p) => value.toLowerCase().includes(p))) throw new Error(`sites/${SITE_SLUG}/site.json: category ${c.path} ${field} must name ${places.join(" or ")}`);
    }
  }
  used.push(...site.gallery.photos);
  const missing = Array.from(new Set(used.filter((k) => !site.photos[k])));
  if (missing.length) throw new Error(`sites/${SITE_SLUG}/site.json: unknown photo keys ${missing.join(", ")}`);
  return site;
}

export const SITE: Site = load();
