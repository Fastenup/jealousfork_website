import { AREAS, ADDRESS_LINE, BIZ, HOURS, KIAN, hoursShort, openStatus, todayName } from "./data";
import { SITE, readSiteFile } from "./config";
import { CSS, DEMO_CSS, REVIEWS_CSS } from "./css";
import { PHOTOS, PHOTO_BASE, type PhotoKey } from "./photos";
import { formatDayHours } from "../../shared/defaultHours";
import type { MenuSection } from "./menu";

export const esc = (s: unknown) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const money = (n: number) => (Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`);
export const isPreview = () => process.env.PREVIEW_SITE === "true";
export const kianOn = () => process.env.KIAN_EMBED === "on" && SITE.sections.kian && !!KIAN;
export const orderOn = () => SITE.sections.order && !!SITE.order.url;
export const orderUrl = () => SITE.order.url as string;
export const awardOn = () => SITE.sections.award && SITE.awards.length > 0;
export const reviewsOn = () => SITE.sections.reviews && SITE.reviews.length > 0;
export const LEGAL_PAGES = (["privacy", "terms"] as const).filter((k) => readSiteFile(`${k}.html`) !== null);

const srcset = (key: PhotoKey) => PHOTOS[key].widths.map((w) => `${PHOTO_BASE}/${key}-${w}.webp ${w}w`).join(", ");

export function img(key: PhotoKey, sizes: string, opts: { eager?: boolean; alt?: string } = {}): string {
  const p = PHOTOS[key];
  return `<img src="${PHOTO_BASE}/${key}-${p.widths[Math.min(1, p.widths.length - 1)]}.webp" srcset="${srcset(key)}" sizes="${sizes}" width="${p.w}" height="${p.h}" alt="${esc(opts.alt ?? p.alt)}"${opts.eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`;
}

/** Rounded, clipped image frame with hover zoom. */
export const media = (key: PhotoKey, sizes: string, opts: { eager?: boolean; alt?: string; cls?: string; tag?: string } = {}) =>
  `<div class="media${opts.cls ? ` ${opts.cls}` : ""}">${opts.tag ? `<span class="tag">${opts.tag}</span>` : ""}${img(key, sizes, opts)}</div>`;

/** Art-directed hero: tall crop on phones, wide crop from 900px. */
export const heroPicture = (tall: PhotoKey, wide: PhotoKey) =>
  `<picture><source media="(min-width:900px)" srcset="${srcset(wide)}" sizes="100vw">${img(tall, "100vw", { eager: true })}</picture>`;

export const ICON = {
  arrow: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>`,
  bag: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 7h12l-1 10H5L4 7Z"/><path d="M7.5 7V5.5a2.5 2.5 0 0 1 5 0V7"/></svg>`,
  phone: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 3h3l1.5 4-2 1.2a9 9 0 0 0 4.3 4.3l1.2-2 4 1.5v3a2 2 0 0 1-2 2A14 14 0 0 1 3 5a2 2 0 0 1 2-2Z"/></svg>`,
  pin: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M10 18s6-5.3 6-10a6 6 0 1 0-12 0c0 4.69 6 10 6 10Z"/><circle cx="10" cy="8" r="2.2"/></svg>`,
};

export const btn = (href: string, label: string, variant = "", extra = "") =>
  `<a class="btn${variant ? ` ${variant}` : ""}" href="${href}"${extra}>${label}<i>${ICON.arrow}</i></a>`;

const rel = (href: string) => (/^https?:/.test(href) ? ' rel="noopener"' : "");
/** The order button. Sites without online ordering get a call button instead. */
export const orderBtn = (variant = "") =>
  orderOn() ? btn(orderUrl(), SITE.order.label, variant, rel(orderUrl())) : btn(`tel:${BIZ.phone}`, `Call ${BIZ.phoneDisplay}`, variant);

export const status = () => {
  const s = openStatus();
  return `<p class="status${s.startsWith("Open now") ? " open" : ""}">${s}</p>`;
};

export const awardCard = () => {
  const a = SITE.awards[0];
  return `<figure class="award"><img src="${a.image}" width="${a.w}" height="${a.h}" alt="${a.by} laurel: ${a.line}, ${a.year}" loading="lazy" decoding="async"><figcaption><b>${a.by}, ${a.year}</b><span>${a.line}</span></figcaption></figure>`;
};

export interface Faq { q: string; a: string }
export const faqHtml = (faqs: Faq[]) =>
  `<div class="faq">${faqs.map((f, i) => `<details class="qa"${i === 0 ? " open" : ""}><summary><h3>${esc(f.q)}</h3><i aria-hidden="true"></i></summary><p>${esc(f.a)}</p></details>`).join("")}</div>`;

export const hoursTable = () => {
  const today = todayName();
  return `<table class="hours"><caption>Opening hours</caption><thead><tr><th scope="col">Day</th><th scope="col">Hours</th></tr></thead><tbody>${HOURS.map((d) => `<tr${d.dayOfWeek === today ? ' class="today"' : ""}><th scope="row">${d.dayOfWeek}</th><td>${formatDayHours(d)}</td></tr>`).join("")}</tbody></table>`;
};

/* ---------- structured data ---------- */

const abs = (p: string) => (/^https?:/.test(p) ? p : `${BIZ.origin}${p}`);

export function restaurantLd() {
  return {
    "@type": "Restaurant",
    "@id": `${BIZ.origin}/#restaurant`,
    name: BIZ.name,
    description: SITE.seo.description,
    url: `${BIZ.origin}/`,
    telephone: BIZ.phone,
    image: SITE.seo.images.map(abs),
    logo: abs(SITE.logo.dark),
    address: { "@type": "PostalAddress", streetAddress: BIZ.street, addressLocality: BIZ.city, addressRegion: BIZ.region, postalCode: BIZ.zip, addressCountry: "US" },
    geo: { "@type": "GeoCoordinates", latitude: SITE.geo.lat, longitude: SITE.geo.lng },
    openingHoursSpecification: HOURS.filter((d) => !d.isClosed).map((d) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: d.dayOfWeek, opens: d.opens, closes: d.closes })),
    servesCuisine: SITE.seo.servesCuisine,
    priceRange: SITE.seo.priceRange,
    ...(SITE.reservations ? { acceptsReservations: SITE.reservations.url } : {}),
    hasMenu: `${BIZ.origin}/full-menu`,
    ...(awardOn() ? { award: `${SITE.awards[0].by} ${SITE.awards[0].year}: ${SITE.awards[0].line}` } : {}),
    sameAs: SITE.sameAs,
    ...(kianOn() && KIAN ? { potentialAction: { "@type": KIAN.flow === "waitlist" ? "JoinAction" : "ReserveAction", name: KIAN.flow === "waitlist" ? "Join the waitlist" : "Reserve a table", target: KIAN.action } } : {}),
  };
}

export const menuLd = (sections: MenuSection[]) => ({
  "@type": "Menu",
  "@id": `${BIZ.origin}/full-menu#menu`,
  name: SITE.fullMenu.schemaName,
  url: `${BIZ.origin}/full-menu`,
  hasMenuSection: sections.map((s) => ({
    "@type": "MenuSection",
    name: s.name,
    hasMenuItem: s.dishes.map((d) => ({
      "@type": "MenuItem",
      name: d.name,
      ...(d.description ? { description: d.description } : {}),
      offers: { "@type": "Offer", price: d.price.toFixed(2), priceCurrency: "USD" },
    })),
  })),
});

/* ---------- page shell ---------- */

const logoImg = (src: string, alt: string, height: number, extra = "") =>
  `<img src="${src}" width="${SITE.logo.w}" height="${SITE.logo.h}" alt="${esc(alt)}"${extra} style="height:${height}px;width:auto">`;

const header = (path: string, over: boolean) => {
  const sheet = [...SITE.nav.sheet, ...(orderOn() ? [[orderUrl(), SITE.order.label]] : [])];
  return `<a class="skip" href="#main">Skip to content</a>
<header class="top${over ? " over" : ""}" id="top"><div class="wrap bar">
<a class="logo" href="/">${logoImg(SITE.logo.dark, `${BIZ.name} home`, SITE.logo.height)}</a>
<nav class="main" aria-label="Main">${SITE.nav.main.map(([h, t]) => `<a href="${h}"${h === path ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>
${orderBtn("sm")}
<details class="mm"><summary aria-label="Open menu">Menu<b></b></summary><nav class="sheet" aria-label="Site">${sheet.map(([h, t]) => `<a href="${h}">${t}</a>`).join("")}<p>${ADDRESS_LINE}<br>${hoursShort(", ")}</p></nav></details>
</div></header>`;
};

const footer = () => {
  const resy = SITE.reservations;
  const li = ([h, t]: string[], extra = "") => `<li><a href="${h}"${extra}>${t}</a></li>`;
  const visit = [
    ...SITE.nav.visit.map((l) => li(l)),
    ...(resy ? [li([resy.url, resy.linkLabel], ' rel="noopener"')] : []),
    ...(orderOn() ? [li([orderUrl(), SITE.order.label])] : []),
  ];
  const nearby = [...AREAS.filter((a) => a.indexed).map((a) => li([`/near/${a.slug}`, a.name])), ...SITE.social.map((l) => li(l, ' rel="noopener"'))];
  const legal = LEGAL_PAGES.map((k) => `<a href="/${k}">${k === "privacy" ? "Privacy" : "Terms"}</a>`).join(" &middot; ");
  return `<footer><div class="wrap">
<div class="cta"><p class="d">${SITE.footer.cta}</p><div class="actions">${orderBtn("light")}${resy ? btn(resy.url, resy.ctaLabel, "glass", ' rel="noopener"') : ""}</div></div>
<div class="cols">
<div><a class="logo" href="/">${logoImg(SITE.logo.light, BIZ.name, SITE.logo.footerHeight, ' loading="lazy"')}</a>
<p style="margin-top:18px">${ADDRESS_LINE}<br><a href="tel:${BIZ.phone}">${BIZ.phoneDisplay}</a><br>${hoursShort(", ")}</p></div>
<div><h2>Eat</h2><ul>${SITE.nav.eat.map((l) => li(l)).join("")}</ul></div>
<div><h2>Visit</h2><ul>${visit.join("")}</ul></div>
${nearby.length ? `<div><h2>${AREAS.length ? "Nearby" : "Follow"}</h2><ul>${nearby.join("")}</ul></div>` : ""}
</div>
<div class="base"><span>&copy; ${new Date().getFullYear()} ${SITE.legalName ?? BIZ.name}.${legal ? ` ${legal}` : ""}</span>${SITE.sections.poweredBy ? `<span>Powered by <a href="https://kian.kaiviu.com/">Kian</a></span>` : ""}</div>
</div></footer>
<nav class="dock" aria-label="Quick actions"${orderOn() ? "" : ' style="grid-template-columns:1fr 1fr"'}>${orderOn() ? `<a href="${orderUrl()}"${rel(orderUrl())}>${ICON.bag}Order</a>` : ""}<a href="tel:${BIZ.phone}">${ICON.phone}Call</a><a href="${BIZ.maps}" rel="noopener">${ICON.pin}Directions</a></nav>${SITE.demo ? `\n<div class="demo-label">${esc(SITE.demo.label)}</div>` : ""}`;
};

// Header state, scroll reveals and the menu section tracker. About 0.6 KB, no dependencies.
const SCRIPT = `<script>(function(){var d=document,h=d.getElementById('top');function s(){h.classList.toggle('solid',scrollY>30)}if(h&&h.classList.contains('over')){s();addEventListener('scroll',s,{passive:true})}
var r=d.querySelectorAll('.rv');if(!('IntersectionObserver'in window)){r.forEach(function(e){e.classList.add('in')});return}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -6% 0px'});r.forEach(function(e){io.observe(e)});
var c=d.querySelectorAll('.chips a');if(c.length){var m={};c.forEach(function(a){m[a.hash.slice(1)]=a});var so=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){c.forEach(function(a){a.classList.remove('on')});var a=m[e.target.id];if(a){a.classList.add('on');a.scrollIntoView({block:'nearest',inline:'center'})}}})},{rootMargin:'-30% 0px -60% 0px'});d.querySelectorAll('.msec').forEach(function(x){so.observe(x)})}})()</script>`;

// Analytics loads after the page is idle and never on preview or demo hosts.
export const analytics = () => {
  const id = SITE.seo.ga4;
  if (isPreview() || SITE.demo || !id) return "";
  return `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${id}',{allow_ad_personalization_signals:false});addEventListener('load',function(){setTimeout(function(){var s=document.createElement('script');s.async=1;s.src='https://www.googletagmanager.com/gtag/js?id=${id}';document.head.appendChild(s)},3000)})</script>`;
};

export interface Page {
  path: string;
  title: string;
  description: string;
  body: string;
  crumb?: string;
  noindex?: boolean;
  faqs?: Faq[];
  extraLd?: object[];
  /** Header floats over a full-bleed hero. */
  over?: boolean;
  preload?: { key: PhotoKey; sizes: string; media?: string }[];
}

export const fontPreload = () => {
  const f = SITE.theme.fonts.display;
  return f.preload ? `<link rel="preload" href="${f.src}" as="font" type="font/woff2" crossorigin>` : "";
};

export function render(p: Page): string {
  const url = `${BIZ.origin}${p.path}`;
  const graph: object[] = [restaurantLd()];
  if (p.crumb) graph.push({ "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: `${BIZ.origin}/` }, { "@type": "ListItem", position: 2, name: p.crumb, item: url }] });
  if (p.faqs?.length) graph.push({ "@type": "FAQPage", "@id": `${url}#faq`, mainEntity: p.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
  graph.push(...(p.extraLd || []));
  const ld = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
  const preloads = (p.preload || []).map((x) => `<link rel="preload" as="image" imagesrcset="${srcset(x.key)}" imagesizes="${x.sizes}"${x.media ? ` media="${x.media}"` : ""} fetchpriority="high">`).join("\n");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<meta name="robots" content="${SITE.demo ? "noindex, nofollow" : p.noindex ? "noindex, follow" : "index, follow, max-image-preview:large"}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(BIZ.name)}">
<meta property="og:url" content="${url}"><meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}"><meta property="og:image" content="${abs(SITE.seo.ogImage)}">
<meta name="twitter:card" content="summary_large_image">
${SITE.seo.bingVerification ? `<meta name="msvalidate.01" content="${SITE.seo.bingVerification}">\n` : ""}<meta name="theme-color" content="${SITE.theme.colors.paper}">
<link rel="icon" href="${SITE.logo.dark}" type="image/webp">
${fontPreload()}
${preloads}
<script>document.documentElement.className+=' js'</script>
<style>${CSS}${reviewsOn() ? REVIEWS_CSS : ""}${SITE.demo ? DEMO_CSS : ""}</style>
${p.noindex ? "" : `<script type="application/ld+json">${ld}</script>`}
${analytics()}
</head>
<body>
${header(p.path, !!p.over)}
<main id="main">
${p.body}
</main>
${footer()}
${SCRIPT}
</body>
</html>`;
}

export { openStatus };
