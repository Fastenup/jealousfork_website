// Server-rendered marketing pages, redirects and crawl files. Ordering stays in the React app.
import express, { type Express, type Request, type Response, type NextFunction } from "express";
import path from "path";
import { AREAS, ADDRESS_LINE, BIZ, HOURS_SENTENCE } from "./data";
import { isPreview, money } from "./layout";
import { getSiteMenu, type MenuSection } from "./menu";
import * as pages from "./pages";

const UPDATED = "2026-12-28"; // bump when page copy changes (sitemap lastmod)

const PAGES: Record<string, (m: MenuSection[]) => string> = {
  "/": pages.home,
  "/full-menu": pages.fullMenu,
  "/breakfast-near-me": pages.breakfast,
  "/brunch": pages.brunch,
  "/pancakes": pages.pancakes,
  "/sandwiches": pages.sandwiches,
  "/burgers": pages.burgers,
  "/about": () => pages.about(),
  "/visit": () => pages.visit(),
  "/faq": pages.faq,
  "/gallery": () => pages.gallery(),
  "/privacy": () => pages.legal("privacy"),
  "/terms": () => pages.legal("terms"),
};
const NOINDEX = new Set(["/privacy", "/terms"]);

const REDIRECTS: Record<string, string> = {
  "/menu": "/full-menu",
  "/menu.html": "/full-menu",
  "/breakfast": "/breakfast-near-me",
  "/pancake": "/pancakes",
  "/best-affordable-burgers-miami": "/burgers",
  "/location": "/visit",
  "/hours": "/visit",
  "/contact": "/visit",
};

const indexedPaths = () => [...Object.keys(PAGES).filter((p) => !NOINDEX.has(p)), ...AREAS.filter((a) => a.indexed).map((a) => `/near/${a.slug}`)];

function sitemap(): string {
  const images: Record<string, string[]> = {
    "/": ["hero-720.webp", "room-1080.webp"],
    "/full-menu": ["blueberry-1080.webp", "steak-720.webp"],
    "/pancakes": ["blueberry-1080.webp", "oreo-1080.webp"],
    "/brunch": ["burrata-720.webp"],
    "/burgers": ["burger-1080.webp"],
  };
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${indexedPaths().map((p) => `<url><loc>${BIZ.origin}${p}</loc><lastmod>${UPDATED}</lastmod>${(images[p] || []).map((i) => `<image:image><image:loc>${BIZ.origin}/img/jf/${i}</image:loc></image:image>`).join("")}</url>`).join("\n")}
</urlset>
`;
}

const robots = () => `User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin

User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: GPTBot
User-agent: ClaudeBot
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: Google-Extended
User-agent: Applebot-Extended
Allow: /
Disallow: /api/
Disallow: /admin

Sitemap: ${BIZ.origin}/sitemap.xml
`;

function llms(menu: MenuSection[]): string {
  const link = (p: string, t: string) => `- [${t}](${BIZ.origin}${p})`;
  return `# Jealous Fork

> Pancake, breakfast, brunch and lunch restaurant in the Kendall area of Miami, Florida.

- Address: ${ADDRESS_LINE} (one block south of Bird Road)
- Phone: ${BIZ.phoneDisplay}
- Hours: ${HOURS_SENTENCE}
- Order online for pickup or delivery during opening hours: ${BIZ.origin}/order
- Reservations: ${BIZ.resy}

## Pages

${[link("/full-menu", "Menu and prices"), link("/pancakes", "Pancakes"), link("/breakfast-near-me", "Breakfast"), link("/brunch", "Brunch"), link("/sandwiches", "Sandwiches"), link("/burgers", "Burgers"), link("/visit", "Hours and location"), link("/about", "Story"), link("/faq", "Questions")].join("\n")}

## Menu (live prices, USD before tax)
${menu.map((s) => `\n### ${s.name}\n${s.dishes.map((d) => `- ${d.name}: ${money(d.price)}`).join("\n")}`).join("\n")}
`;
}

export function registerSite(app: Express) {
  // Long cache for versioned-by-name photo and font files.
  app.use("/img", express.static(path.resolve(process.cwd(), "public", "img"), { maxAge: "30d" }));
  app.use("/fonts", express.static(path.resolve(process.cwd(), "public", "fonts"), { maxAge: "365d", immutable: true }));

  app.use(async (req: Request, res: Response, next: NextFunction) => {
    if (isPreview()) res.setHeader("X-Robots-Tag", "noindex, nofollow");
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    try {
      const trimmed = req.path.length > 1 ? req.path.replace(/\/+$/, "") : req.path;
      const query = req.url.slice(req.path.length);
      const target = REDIRECTS[trimmed] ?? (/^\/menu\//.test(trimmed) ? "/full-menu" : null);
      if (target) return res.redirect(301, target + query);

      if (trimmed === "/robots.txt") return res.type("text/plain").send(robots());
      if (trimmed === "/sitemap.xml") return res.type("application/xml").send(sitemap());
      if (trimmed === "/llms.txt") return res.type("text/plain").send(llms(await getSiteMenu()));

      const area = /^\/near\/([a-z-]+)$/.exec(trimmed);
      if (!PAGES[trimmed] && !area) return next();
      if (trimmed !== req.path) return res.redirect(301, trimmed + query);

      const menu = await getSiteMenu();
      const html = area ? pages.area(area[1], menu) : PAGES[trimmed](menu);
      if (!html) return next();
      res.setHeader("Cache-Control", "no-cache");
      res.type("html").send(html);
    } catch (error) {
      next(error);
    }
  });
}
