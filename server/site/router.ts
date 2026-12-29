// Server-rendered marketing pages, redirects and crawl files. Ordering stays in the React app.
import express, { type Express, type Request, type Response, type NextFunction } from "express";
import path from "path";
import { AREAS, ADDRESS_LINE, BIZ, HOURS_SENTENCE } from "./data";
import { LEGAL_PAGES, isPreview, locationPath, money, orderOn, orderUrl } from "./layout";
import { SITE } from "./config";
import { getSiteMenu, type MenuSection } from "./menu";
import * as pages from "./pages";

const on = SITE.sections;

const PAGES: Record<string, (m: MenuSection[]) => string> = {
  "/": pages.home,
  "/full-menu": pages.fullMenu,
  ...Object.fromEntries(SITE.categories.map((c) => [c.path, (m: MenuSection[]) => pages.category(c, m)])),
  ...Object.fromEntries(SITE.locations.map((l) => [locationPath(l), () => pages.location(l)])),
  ...(on.about ? { "/about": () => pages.about() } : {}),
  ...(on.visit ? { "/visit": () => pages.visit() } : {}),
  ...(on.faq ? { "/faq": pages.faq } : {}),
  ...(on.gallery ? { "/gallery": () => pages.gallery() } : {}),
  ...Object.fromEntries(LEGAL_PAGES.map((k) => [`/${k}`, () => pages.legal(k)])),
};
const NOINDEX = new Set(["/privacy", "/terms"]);

const REDIRECTS = SITE.seo.redirects;

const indexedPaths = () => [...Object.keys(PAGES).filter((p) => !NOINDEX.has(p)), ...AREAS.filter((a) => a.indexed).map((a) => `/near/${a.slug}`)];

function sitemap(): string {
  const images = SITE.seo.sitemapImages;
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${indexedPaths().map((p) => `<url><loc>${BIZ.origin}${p}</loc><lastmod>${SITE.updated}</lastmod>${(images[p] || []).map((i) => `<image:image><image:loc>${BIZ.origin}${SITE.photoBase}/${i}</image:loc></image:image>`).join("")}</url>`).join("\n")}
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
  const link = ([p, t]: string[]) => `- [${t}](${BIZ.origin}${p})`;
  const facts = [
    `Address: ${ADDRESS_LINE}${BIZ.note ? ` (${BIZ.note})` : ""}`,
    `Phone: ${BIZ.phoneDisplay}`,
    `Hours: ${HOURS_SENTENCE}`,
    ...(orderOn() ? [`Order online for pickup or delivery during opening hours: ${/^https?:/.test(orderUrl()) ? "" : BIZ.origin}${orderUrl()}`] : []),
    ...(SITE.reservations ? [`Reservations: ${SITE.reservations.url}`] : []),
  ];
  return `# ${BIZ.name}
${SITE.demo ? `\n${SITE.demo.label}\n` : ""}
> ${SITE.seo.llmsSummary}

${facts.map((f) => `- ${f}`).join("\n")}

## Pages

${[...SITE.seo.llmsPages, ...SITE.locations.map((l): [string, string] => [locationPath(l), `${l.area} location`])].map(link).join("\n")}

## Menu (live prices, USD before tax)
${menu.map((s) => `\n### ${s.name}\n${s.dishes.map((d) => `- ${d.name}: ${money(d.price)}`).join("\n")}`).join("\n")}
`;
}

export function registerSite(app: Express) {
  // Long cache for versioned-by-name photo and font files.
  app.use("/img", express.static(path.resolve(process.cwd(), "public", "img"), { maxAge: "30d" }));
  app.use("/fonts", express.static(path.resolve(process.cwd(), "public", "fonts"), { maxAge: "365d", immutable: true }));

  app.use(async (req: Request, res: Response, next: NextFunction) => {
    if (isPreview() || SITE.demo) res.setHeader("X-Robots-Tag", "noindex, nofollow");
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
