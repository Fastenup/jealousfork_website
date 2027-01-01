import { AREAS, BIZ, KIAN, LOCATIONS, PRIMARY, hoursShort, addressLine, openStatus, todayName } from "./data";
import type { Location } from "./schema";
import { SITE, readSiteFile } from "./config";
import { CSS, DEMO_CSS, REVIEWS_CSS } from "./css";
import { PHOTOS, PHOTO_BASE, type PhotoKey } from "./photos";
import { formatDayHours } from "../../shared/defaultHours";
import type { MenuSection, PublicDish } from "./menu";

export const esc = (s: unknown) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const money = (n: number) => (Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`);
export const isPreview = () => process.env.PREVIEW_SITE === "true";
export const kianOn = () => process.env.KIAN_EMBED === "on" && SITE.sections.kian && !!KIAN;
export const orderOn = () => SITE.sections.order && !!SITE.order.url;
export const orderUrl = () => SITE.order.url as string;
export const awardOn = () => SITE.sections.award && SITE.awards.length > 0;
export const reviewsOn = () => SITE.sections.reviews && SITE.reviews.length > 0;
export const loyaltyOn = () => SITE.loyalty.enabled && kianOn();
export const locationPath = (l: Location) => `/locations/${l.slug}`;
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
  cal: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 5h12v12H4V5Zm0 4h12M7 3v4m6-4v4"/></svg>`,
  pin: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M10 18s6-5.3 6-10a6 6 0 1 0-12 0c0 4.69 6 10 6 10Z"/><circle cx="10" cy="8" r="2.2"/></svg>`,
};

export const btn = (href: string, label: string, variant = "", extra = "") =>
  `<a class="btn${variant ? ` ${variant}` : ""}" href="${href}"${extra}>${label}<i>${ICON.arrow}</i></a>`;

const rel = (href: string) => (/^https?:/.test(href) ? ' rel="noopener"' : "");
/** The order button. Sites without online ordering get a call button instead. */
export const orderBtn = (variant = "") =>
  orderOn() ? btn(orderUrl(), SITE.order.label, variant, rel(orderUrl())) : btn(`tel:${BIZ.phone}`, `Call ${BIZ.phoneDisplay}`, variant);

/* ---------- quick add: the menu pages fill the same cart the ordering app reads ---------- */
/** Only the built-in ordering app with a live Square menu has a cart to add to. */
const quickAddOn = () => orderOn() && !!SITE.order.builtin && SITE.menu.source === "square";

export function addBtn(d: PublicDish): string {
  if (!quickAddOn() || !d.cart) return "";
  const label = `aria-label="Add ${esc(d.name)} to your order"`;
  // A dish that needs a choice, or offers a dietary one, opens its options in the ordering app instead of going in blind.
  return d.cart.options
    ? `<a class="add" href="${orderUrl()}?item=${encodeURIComponent(d.id)}" ${label}>+ Add</a>`
    : `<button type="button" class="add" data-add="${esc(d.id)}" data-name="${esc(d.cart.name)}" data-price="${d.cart.price}" ${label}>+ Add</button>`;
}

// Storage key and item shape come from client/src/contexts/CartContext.tsx.
const cartBar = () =>
  quickAddOn()
    ? `\n<a class="vieworder" id="vieworder" href="/checkout" hidden><span>View order (<b data-n></b>)</span><b data-sum></b></a>
<script>(function(){var d=document,K='jealous-fork-cart',bar=d.getElementById('vieworder');
function read(){try{var c=JSON.parse(localStorage.getItem(K))||{};if(!Array.isArray(c.items))c.items=[];return c}catch(e){return{items:[]}}}
function paint(){var n=0,t=0;read().items.forEach(function(i){n+=i.quantity;t+=(i.price+(i.modifiers||[]).reduce(function(s,m){return s+m.price},0))*i.quantity});bar.hidden=!n;d.body.classList.toggle('has-order',!!n);bar.querySelector('[data-n]').textContent=n;bar.querySelector('[data-sum]').textContent='$'+t.toFixed(2)}
d.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button[data-add]');if(!b)return;var c=read(),id=b.getAttribute('data-add'),line=c.items.filter(function(i){return(i.cartLineId||String(i.id))===id})[0];
if(line)line.quantity++;else c.items.push({id:id,name:b.getAttribute('data-name'),price:Number(b.getAttribute('data-price')),cartLineId:id,quantity:1});
try{localStorage.setItem(K,JSON.stringify({items:c.items,deliveryFee:c.deliveryFee||0}))}catch(x){location.href='${orderUrl()}';return}
paint();b.textContent='Added';clearTimeout(b.t);b.t=setTimeout(function(){b.textContent='+ Add'},1200)});
addEventListener('pageshow',paint);addEventListener('storage',paint);paint()})()</script>`
    : "";

/** The one action that stays on screen: header button on wide screens, first dock item on phones. */
export function primaryCta(loc: Location = PRIMARY) {
  if (SITE.cta.sticky === "kian" && kianOn() && KIAN) {
    const wait = KIAN.flow === "waitlist";
    return { href: KIAN.action, label: wait ? "Join the waitlist" : "Reserve a table", short: wait ? "Waitlist" : "Reserve", icon: ICON.cal, attrs: ` rel="noopener" data-kian-open="${KIAN.slug}"` };
  }
  if (orderOn()) {
    const href = loc.orderUrl ?? orderUrl();
    return { href, label: SITE.order.label, short: "Order", icon: ICON.bag, attrs: rel(href) };
  }
  return { href: `tel:${loc.phone}`, label: `Call ${loc.phoneDisplay}`, short: null, icon: ICON.phone, attrs: "" };
}

export const status = (hours = PRIMARY.hours) => {
  const s = openStatus(new Date(), hours);
  return `<p class="status${s.startsWith("Open now") ? " open" : ""}">${s}</p>`;
};

export const awardCard = () => {
  const a = SITE.awards[0];
  return `<figure class="award"><img src="${a.image}" width="${a.w}" height="${a.h}" alt="${a.by} laurel: ${a.line}, ${a.year}" loading="lazy" decoding="async"><figcaption><b>${a.by}, ${a.year}</b><span>${a.line}</span></figcaption></figure>`;
};

export interface Faq { q: string; a: string }
export const faqHtml = (faqs: Faq[]) =>
  `<div class="faq">${faqs.map((f, i) => `<details class="qa"${i === 0 ? " open" : ""}><summary><h3>${esc(f.q)}</h3><i aria-hidden="true"></i></summary><p>${esc(f.a)}</p></details>`).join("")}</div>`;

export const hoursTable = (hours = PRIMARY.hours) => {
  const today = todayName();
  return `<table class="hours"><caption>Opening hours</caption><thead><tr><th scope="col">Day</th><th scope="col">Hours</th></tr></thead><tbody>${hours.map((d) => `<tr${d.dayOfWeek === today ? ' class="today"' : ""}><th scope="row">${d.dayOfWeek}</th><td>${formatDayHours(d)}</td></tr>`).join("")}</tbody></table>`;
};

/* ---------- structured data ---------- */

const abs = (p: string) => (/^https?:/.test(p) ? p : `${BIZ.origin}${p}`);

/** Restaurant node. onLocationPage adds that store's own URL and order action. */
export function restaurantLd(loc: Location = PRIMARY, onLocationPage = false) {
  const actions = [
    ...(kianOn() && KIAN ? [{ "@type": KIAN.flow === "waitlist" ? "JoinAction" : "ReserveAction", name: KIAN.flow === "waitlist" ? "Join the waitlist" : "Reserve a table", target: KIAN.action }] : []),
    ...(onLocationPage && orderOn() ? [{ "@type": "OrderAction", target: abs(loc.orderUrl ?? orderUrl()) }] : []),
  ];
  return {
    "@type": "Restaurant",
    "@id": loc === PRIMARY ? `${BIZ.origin}/#restaurant` : `${BIZ.origin}${locationPath(loc)}#restaurant`,
    name: BIZ.name,
    description: SITE.seo.description,
    url: onLocationPage ? `${BIZ.origin}${locationPath(loc)}` : `${BIZ.origin}/`,
    telephone: loc.phone,
    image: SITE.seo.images.map(abs),
    logo: abs(SITE.logo.dark),
    address: { "@type": "PostalAddress", streetAddress: loc.address.street, addressLocality: loc.address.city, addressRegion: loc.address.region, postalCode: loc.address.zip, addressCountry: "US" },
    geo: { "@type": "GeoCoordinates", latitude: loc.geo.lat, longitude: loc.geo.lng },
    openingHoursSpecification: loc.hours.filter((d) => !d.isClosed).map((d) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: d.dayOfWeek, opens: d.opens, closes: d.closes })),
    servesCuisine: SITE.seo.servesCuisine,
    priceRange: SITE.seo.priceRange,
    ...(SITE.reservations ? { acceptsReservations: SITE.reservations.url } : {}),
    hasMenu: `${BIZ.origin}/full-menu`,
    ...(awardOn() ? { award: `${SITE.awards[0].by} ${SITE.awards[0].year}: ${SITE.awards[0].line}` } : {}),
    sameAs: SITE.sameAs,
    ...(actions.length ? { potentialAction: actions.length === 1 ? actions[0] : actions } : {}),
  };
}

export const menuLd = (sections: Pick<MenuSection, "name" | "dishes">[], path = "/full-menu", name = SITE.fullMenu.schemaName) => ({
  "@type": "Menu",
  "@id": `${BIZ.origin}${path}#menu`,
  name,
  url: `${BIZ.origin}${path}`,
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

const header = (path: string, over: boolean, loc: Location) => {
  const cta = primaryCta(loc);
  const sheet = [...SITE.nav.sheet, ...(orderOn() ? [[orderUrl(), SITE.order.label]] : [])];
  return `<a class="skip" href="#main">Skip to content</a>
<header class="top${over ? " over" : ""}" id="top"><div class="wrap bar">
<a class="logo" href="/">${logoImg(SITE.logo.dark, `${BIZ.name} home`, SITE.logo.height)}</a>
<nav class="main" aria-label="Main">${SITE.nav.main.map(([h, t]) => `<a href="${h}"${h === path ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>
${btn(cta.href, cta.label, "sm", cta.attrs)}
<details class="mm"><summary aria-label="Open menu">Menu<b></b></summary><nav class="sheet" aria-label="Site">${sheet.map(([h, t]) => `<a href="${h}">${t}</a>`).join("")}<p>${addressLine(loc)}<br>${hoursShort(", ", loc.hours)}</p></nav></details>
</div></header>`;
};

const footer = (loc: Location) => {
  const cta = primaryCta(loc);
  const resy = SITE.reservations;
  const li = ([h, t]: string[], extra = "") => `<li><a href="${h}"${extra}>${t}</a></li>`;
  const visit = [
    ...SITE.nav.visit.map((l) => li(l)),
    ...LOCATIONS.map((l) => li([locationPath(l), `${l.area} location`])),
    ...(resy ? [li([resy.url, resy.linkLabel], ' rel="noopener"')] : []),
    ...(orderOn() ? [li([orderUrl(), SITE.order.label])] : []),
  ];
  const nearby = [...AREAS.filter((a) => a.indexed).map((a) => li([`/near/${a.slug}`, a.name])), ...SITE.social.map((l) => li(l, ' rel="noopener"'))];
  const legal = LEGAL_PAGES.map((k) => `<a href="/${k}">${k === "privacy" ? "Privacy" : "Terms"}</a>`).join(" &middot; ");
  return `<footer><div class="wrap">
<div class="cta"><p class="d">${SITE.footer.cta}</p><div class="actions">${orderBtn("light")}${resy ? btn(resy.url, resy.ctaLabel, "glass", ' rel="noopener"') : ""}</div></div>
<div class="cols">
<div><a class="logo" href="/">${logoImg(SITE.logo.light, BIZ.name, SITE.logo.footerHeight, ' loading="lazy"')}</a>
<p style="margin-top:18px">${addressLine(loc)}<br><a href="tel:${loc.phone}">${loc.phoneDisplay}</a><br>${hoursShort(", ", loc.hours)}</p></div>
<div><h2>Eat</h2><ul>${SITE.nav.eat.map((l) => li(l)).join("")}</ul></div>
<div><h2>Visit</h2><ul>${visit.join("")}</ul></div>
${nearby.length ? `<div><h2>${AREAS.length ? "Nearby" : "Follow"}</h2><ul>${nearby.join("")}</ul></div>` : ""}
</div>
<div class="base"><span>&copy; ${new Date().getFullYear()} ${SITE.legalName ?? BIZ.name}.${legal ? ` ${legal}` : ""}</span>${SITE.sections.poweredBy ? `<span>Powered by <a href="https://kian.kaiviu.com/">Kian</a></span>` : ""}</div>
</div></footer>
<nav class="dock" aria-label="Quick actions"${cta.short ? "" : ' style="grid-template-columns:1fr 1fr"'}>${cta.short ? `<a href="${cta.href}"${cta.attrs}>${cta.icon}${cta.short}</a>` : ""}<a href="tel:${loc.phone}">${ICON.phone}Call</a><a href="${loc.maps}" rel="noopener">${ICON.pin}Directions</a></nav>${SITE.demo ? `\n<div class="demo-label">${esc(SITE.demo.label)}</div>` : ""}`;
};

// Header state, scroll reveals and the menu section tracker. About 0.6 KB, no dependencies.
const SCRIPT = `<script>(function(){var d=document,h=d.getElementById('top');function s(){h.classList.toggle('solid',scrollY>30)}if(h&&h.classList.contains('over')){s();addEventListener('scroll',s,{passive:true})}
var r=d.querySelectorAll('.rv');if(!('IntersectionObserver'in window)){r.forEach(function(e){e.classList.add('in')});return}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -6% 0px'});r.forEach(function(e){io.observe(e)});
var c=d.querySelectorAll('.chips a');if(c.length){var m={};c.forEach(function(a){m[a.hash.slice(1)]=a});var so=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){c.forEach(function(a){a.classList.remove('on')});var a=m[e.target.id];if(a){a.classList.add('on');a.scrollIntoView({block:'nearest',inline:'center'})}}})},{rootMargin:'-30% 0px -60% 0px'});d.querySelectorAll('.msec').forEach(function(x){so.observe(x)})}})()</script>`;

// Kian's floating button appears late and sits bottom right: hide it while it would cover a hero button.
const FLOAT_GUARD = `<script>(function(){function c(){var f=document.querySelector('[data-kian-reserve]');if(!f)return;var a=f.getBoundingClientRect(),hit=false;document.querySelectorAll('.hero .actions .btn,.phead .actions .btn').forEach(function(e){var b=e.getBoundingClientRect();if(b.left<a.right+8&&b.right>a.left-8&&b.top<a.bottom+8&&b.bottom>a.top-8)hit=true});f.style.visibility=hit?'hidden':''}addEventListener('scroll',c,{passive:true});addEventListener('resize',c);addEventListener('load',c);new MutationObserver(c).observe(document.body,{childList:true})})()</script>`;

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
  /** Set on a location page: its own NAP, JSON-LD and sticky actions. */
  location?: Location;
  preload?: { key: PhotoKey; sizes: string; media?: string }[];
}

export const fontPreload = () => {
  const f = SITE.theme.fonts.display;
  return f.preload ? `<link rel="preload" href="${f.src}" as="font" type="font/woff2" crossorigin>` : "";
};

export function render(p: Page): string {
  const url = `${BIZ.origin}${p.path}`;
  const loc = p.location ?? PRIMARY;
  const graph: object[] = [restaurantLd(loc, !!p.location)];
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
<style>${CSS}${reviewsOn() ? REVIEWS_CSS : ""}${SITE.demo ? DEMO_CSS : ""}${SITE.cta.sticky === "kian" && kianOn() ? "button[data-kian-reserve]{display:none}" : ""}</style>
<script type="application/ld+json">${ld}</script>
${analytics()}
</head>
<body>
${header(p.path, !!p.over, loc)}
<main id="main">
${p.body}
</main>
${footer(loc)}
${SCRIPT}${cartBar()}${kianOn() ? `\n${FLOAT_GUARD}` : ""}
</body>
</html>`;
}

export { openStatus };
