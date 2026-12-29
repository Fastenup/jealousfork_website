# Kian Sites: customer #2 in under an hour

One codebase renders any restaurant from `sites/<slug>/`. `SITE_CONFIG=<slug>` picks it at boot (default `jealous-fork`).
The config is checked on boot (`server/site/schema.ts`): a missing field, bad colour or unknown photo key stops the server
with a message naming it.

- `sites/jealous-fork/`: customer #1.
- `sites/quillfern/`: a fictional Tampa noodle house (noindex, "Template demo" label). Copy this folder to start.

## Timeline

| Minutes | Step |
|---|---|
| 0 to 10 | Intake: the checklist below |
| 10 to 20 | `cp -r sites/quillfern sites/<slug>`, fill business facts, hours, theme. Delete `demo` |
| 20 to 30 | Photos and logo: `node scripts/site-photos.mjs <slug> <folder>`, paste the `photos` block, write alt text |
| 30 to 45 | Menu mapping, copy, keyword pages, FAQ |
| 45 to 60 | Local run, `node scripts/site-gate.mjs`, preview deploy |

The hour assumes the assets are in hand. DNS changes and owner approval wait on people.

## Assets checklist

- [ ] Logo, dark and light versions (webp or svg)
- [ ] 10 to 20 real photos the restaurant owns: one tall hero, one wide hero (1920px or more), room, dishes
- [ ] Menu source: Square access token, application id and location id, or a price list for `menu.json`
- [ ] For every location: address, phone and hours for all 7 days, confirmed by the owner
- [ ] Address, geocoded (US Census geocoder, free), phone, social and listing links
- [ ] Keywords: city, neighbourhoods, 3 to 6 dishes people search for
- [ ] Kian slug and flow (`waitlist` or `reserve`)
- [ ] Proof for every claim (award photo, article link)
- [ ] Privacy and terms text (`privacy.html`, `terms.html`), optional

## Copy rules

- No fake or generated reviews, ratings, counts or scarcity. Reviews only as real quotes the owner supplied.
- Verified claims only. Every award needs `proof`. Do not write "best" or "#1" without it.
- No asterisks and no em dashes.
- Never type a price into copy. Use tokens.
- Area pages: add a `routes` entry only when the directions are real and specific. Others stay noindex.
- Keyword pages must each have their own title, H1 and copy.

## Copy tokens

Any copy field marked (T) may use: `{name} {address} {city} {phone} {hours} {hoursShort} {area}` and menu tokens
`{price:dish name}`, `{range:set}`, `{count:set}`, `{list:set}`, `{desc:set}`, plus `{pic:photoKey}` in `home.statement`.
`[[ optional sentence ]]` disappears when a token inside it has no value. A list of strings is a fallback chain:
`["Lattes are {price:latte}.", "Ask us about coffee."]`. Dish names are lowercase. Fields may contain the HTML
`<em>` (muted second half of a headline) and `<span>`. Config is trusted input: only we edit it.

## Config fields (`site.json`)

| Field | What it is |
|---|---|
| `slug` | Folder name |
| `demo.label` | Only for fictional or sales demos: noindex everywhere, no analytics, no schedulers, visible label |
| `updated` | Sitemap lastmod. Bump when copy changes |
| `name`, `legalName` | Trading name; optional legal name in the footer |
| `origin` | Canonical origin, `https://www.example.com`. A `www.` origin also redirects the bare domain |
| `locations[]` | One entry per store, at least one. The first is primary (header, footer, category and area pages). See Location pages |
| `locations[].{slug,area}` | URL `/locations/<slug>`; neighbourhood used in title and H1 |
| `locations[].address.{street,city,region,zip,note}` | `note` is a short landmark used in llms.txt and on the page |
| `locations[].{geo,phone,phoneDisplay,maps,photo}` | Map point, `+1-...` and `(305) ...`, directions link, photo key |
| `locations[].orderUrl` | Optional order page for that store |
| `timezone` | IANA zone |
| `locations[].hours[7]` | Monday to Sunday: `dayOfWeek, opens, closes` ("09:00"), `isClosed`. All hours text, the open/closed pill and JSON-LD come from this one record |
| `cta.sticky` | `order` (default) or `kian`. See Sticky button |
| `loyalty.enabled` | Default `false`. See Loyalty slots |
| `social[]`, `sameAs[]` | Footer `[url, label]` pairs; JSON-LD profile links |
| `reservations.{url,ctaLabel,linkLabel}` | Optional third party booking link |
| `order.{builtin,url,label}` | `builtin: true` serves the Square ordering app at `/order`. Otherwise `url` is the external order page, or `null` |
| `seo.description`, `servesCuisine`, `priceRange`, `images`, `ogImage` | Restaurant JSON-LD and social card |
| `seo.llmsSummary`, `llmsPages` | llms.txt |
| `seo.sitemapImages` | `{ "/path": ["file.webp"] }` inside `photoBase` |
| `seo.ga4`, `bingVerification`, `redirects` | Optional analytics id, Bing tag, `{old: new}` 301s |
| `theme.colors` | `ink` (text, buttons), `paper` (page), `oat`, `oat2` (soft blocks), `cream` (on ink), `white`, `mute`, `dmute` (muted text on light and dark), `shade` (hero overlay). 6 digit hex. Check contrast |
| `theme.radius`, `radiusSmall` | Card and thumbnail corners |
| `theme.fonts.display` | `family, src, weight, preload`. Self hosted woff2 in `public/fonts` (subset with `pyftsubset`), licence file beside it |
| `theme.fonts.fallback` | `family, local[], sizeAdjust, ascent, descent` to keep layout shift at 0 |
| `theme.fonts.body` | `family, faces[{weight,src}]` |
| `logo.{dark,light,w,h,height,footerHeight}` | Use a black `dark` logo: it is inverted to white over the hero |
| `photoBase`, `photos` | `/img/<slug>` and `{key: {alt, widths, w, h}}`; files are `<key>-<width>.webp` |
| `menu.source`, `menu.file` | `square` (env credentials, `SQUARE_LOCATION_ID` picks the location) or `file` with `menu.json` |
| `menu.sections` | POS category (lowercase, no commas) to heading, in display order |
| `menu.hidden`, `photoByDish`, `fixes` | Hidden categories; dish name to photo key; `[regex, replacement]` typo fixes |
| `sets` | Named dish groups: `{section}`, `{names}` or a list of both |
| `awards[]` | `by, year, line, image, w, h, proof`. The first is shown |
| `reviews[]` | `quote, name, source`. Real, owner supplied only |
| `kian.{slug,flow,secondaryLabel}` | Embed, booking link, JoinAction (waitlist) or ReserveAction (reserve). Needs env `KIAN_EMBED=on` |
| `sections.*` | On or off: `hero statement marquee featured index story award reviews visit faq about gallery areas order kian poweredBy` |
| `nav.{main,sheet,more,eat,visit}` | `[href, label]` lists. Remove links to sections you switch off. The order link is added for you |
| `footer.cta` | Big footer line |
| `home.*` | `title, description`(T)`, h1, lead`(T)`, heroTall, heroWide, statement`(T)`, marquee{set,strip}, featured{eyebrow,h2,lead`(T)`,button,dishes}, index{eyebrow,h2,rows[{href,title,photo,text`(T)`}]}, story{photo,eyebrow,h2,text`(T)`,button}` |
| `visit.*` | `title, description`(T)`, heading, lead`(T)`, photo, faqTitle, faqs`(T). The first FAQ must be the opening hours one (area pages reuse it) |
| `fullMenu.*` | `title, description`(T)`, h1, lead`(T)`, schemaName` |
| `categories[]` | Food category pages: `path, crumb, title, description`(T)`, h1, lead`(T)`, photo, stripExtra, featured[], tables[[caption,set]], story{h2,text`(T)`,photo}, faqTitle, faqs`(T). Title and H1 must each name the primary city or area, or the server will not start |
| `about.*` | `crumb, title, description, h1, lead, photo, stripExtra, chapters[{eyebrow,h2,text,photo,tone,flip,wide,actions}]` |
| `faq.*`, `gallery.*` | `title, description, h1, lead, faqs`; `crumb, title, description, lead, photos[]` |
| `areas.*` | `names[], routes{slug: directions}, title, description, h1, faqQuestion, fallbackLead` (use `{area}`)`, photo, tableCaption, dishes[]` |
| `notFound.{h1,lead}` | 404 page |

Generated from the above: JSON-LD (Restaurant on every page including the ordering app shell, Menu on the full menu
and category pages, FAQPage, BreadcrumbList, JoinAction or ReserveAction, OrderAction on location pages), meta,
canonical, sitemap.xml, robots.txt, llms.txt, location pages and area pages.

## Location pages

`locations[]` gives one page per store at `/locations/<slug>`: its own hours and open status, phone, address, map link,
order button, Restaurant JSON-LD with OrderAction, and links to the other stores. Header, footer and phone dock on that
page use that store's details. Footers link every location. The built in ordering app supports one Square location; for
several stores give each an `orderUrl`.

## Food category pages

`categories[]` gives pages such as "Pancakes in Kendall, Miami": copy, photo strip, priced dish tables, FAQ and a
Menu JSON-LD of the dishes on that page. Aim for 6 or more dishes and distinct copy per page.

## Menu photos

Each row on the full menu uses, in order: the POS (Square) item image, resized by `/thumb`; the `menu.photoByDish`
config photo; a clean text-only row. Jealous Fork on 2026-12-29: 20 of 102 items have a photo
(19 Square, 1 config), 82 show the no-photo row. Adding photos to Square items raises this with no code change.

```
curl -s <url>/full-menu | grep -o '<article class="dish[^"]*">' | sort | uniq -c
```

## Sticky button

The header button (900px and up) and the first item of the phone dock (below 900px) are one component
(`primaryCta` in `layout.ts`). `cta.sticky: "order"` shows the order label, or a call button if there is no ordering.
`cta.sticky: "kian"` follows the Kian flow: "Join the waitlist" or "Reserve a table" (dock: "Waitlist" or "Reserve"),
linking to Kian and opening the embed where the page has it. It falls back to order while `KIAN_EMBED` is off.
Jealous Fork uses `order`; its waitlist button is Kian's own floating one.

## Loyalty slots

Off by default. They render only with `loyalty.enabled: true`, a `kian.slug`, `sections.kian` and `KIAN_EMBED=on`:

- home: a "Rewards" section with an empty `data-kian-rewards="<slug>"` mount
- booking area: a hidden `data-kian-points="<slug>" data-kian-context="booking"` line
- cart and checkout: the same with context `cart` and `checkout` (built in ordering only)

No points, numbers or promises are written by the template. Kian supplies the data later; `embed.js` does not fill these
mounts yet, so keep the flag off until it does (the Rewards heading would sit above an empty block).

## Limits (read before selling)

- The built in ordering and admin app (`client/`) still carries Jealous Fork branding and needs Square. For another
  restaurant set `order.builtin: false` and use their existing order page until the client reads the config.
- `shared/defaultHours.ts` still drives the ordering app's open/closed gate. The site pages use `hours` in the config.
- `public/` is shared by all sites (including Jealous Fork images and search verification files). Remove other
  restaurants' files from a customer's deploy if that matters.
- Legal pages show only if `privacy.html` / `terms.html` exist.

## Run and check

```
npm run build
SITE_CONFIG=<slug> PORT=5611 DATABASE_URL=<any postgres url> node dist/index.js
node scripts/site-gate.mjs http://localhost:5611
```

## Deploy

1. New Coolify app from this repo and branch, Dockerfile build.
2. Env: `SITE_CONFIG=<slug>`, `PREVIEW_SITE=true`, `ONLINE_ORDERING_DISABLED=true`, `KIAN_EMBED=off`, `DATABASE_URL`,
   `SESSION_SECRET` and admin variables; for Square menus `SQUARE_ACCESS_TOKEN`, `SQUARE_APPLICATION_ID`,
   `SQUARE_LOCATION_ID`, each restaurant's own. Never reuse another restaurant's credentials.
3. Preview on an sslip.io host. Run the gates. Owner approves.
4. Swap: point DNS (`www` CNAME or A, apex redirect) to the server, set the domain in Coolify, set
   `PREVIEW_SITE=false`, turn `KIAN_EMBED=on` once the Kian slug exists, redeploy, re-run the gates, submit the sitemap.
5. Keep the old site reachable until the gates pass on the real domain.

## QA gates

- `scripts/site-gate.mjs` passes: every sitemap page 200 to a crawler, unique title and one unique H1, canonical,
  JSON-LD parses, prices visible without JavaScript, no asterisks, em dashes, unfilled tokens or unproven claims.
- Lighthouse mobile 95 or better on home, full menu and one keyword page. Preview SEO score is low only because of noindex.
- Schema: validate JSON-LD against the schema.org vocabulary after any change to `layout.ts`.
- Owner has read every page, price and hour.
- `KIAN_EMBED=on`: the button opens the right restaurant; a missing slug falls back to a plain link.
