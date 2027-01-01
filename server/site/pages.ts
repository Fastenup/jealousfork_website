import { AREAS, ADDRESS_LINE, BIZ, HOURS_SENTENCE, KIAN, LOCATIONS, PRIMARY, addressLine, hoursSentence, hoursShort, type Area } from "./data";
import { SITE, readSiteFile } from "./config";
import { addBtn, awardCard, awardOn, btn, esc, faqHtml, heroPicture, hoursTable, img, kianOn, locationPath, loyaltyOn, media, menuLd, money, orderBtn, primaryCta, render, reviewsOn, status, type Faq, type Page } from "./layout";
import { fill, type Resolver } from "./template";
import type { MenuSection, PublicDish } from "./menu";
import { PHOTOS, type PhotoKey } from "./photos";
import type { DishSet, Location, Site } from "./schema";

const on = SITE.sections;

/* ---------- menu helpers and copy tokens ---------- */
const section = (m: MenuSection[], key: string) => m.find((s) => s.key === key)?.dishes ?? [];
const pick = (m: MenuSection[], names: string[]) => {
  const all = m.flatMap((s) => s.dishes);
  return names.map((n) => all.find((d) => d.name.toLowerCase() === n)).filter((d): d is PublicDish => !!d);
};
const resolveSet = (m: MenuSection[], set: DishSet): PublicDish[] =>
  Array.isArray(set) ? set.flatMap((s) => resolveSet(m, s)) : "section" in set ? section(m, set.section) : pick(m, set.names);
const dishes = (m: MenuSection[], name: string) => (SITE.sets[name] ? resolveSet(m, SITE.sets[name]) : []);
const range = (d: PublicDish[]) => (d.length ? `${money(Math.min(...d.map((x) => x.price)))} to ${money(Math.max(...d.map((x) => x.price)))}` : "");
const priceOf = (m: MenuSection[], name: string) => { const d = pick(m, [name])[0]; return d ? money(d.price) : ""; };

const pill = (key: PhotoKey) => `<span class="pic">${img(key, "120px", { alt: "" })}</span>`;

/** Fills {tokens} in config copy. Prices and ranges come from the menu passed in. */
const copy = (m: MenuSection[] = [], area = "") => {
  const resolver: Resolver = (token, arg = "") => {
    switch (token) {
      case "name": return BIZ.name;
      case "address": return ADDRESS_LINE;
      case "city": return BIZ.city;
      case "phone": return BIZ.phoneDisplay;
      case "hours": return HOURS_SENTENCE;
      case "hoursShort": return hoursShort(", ");
      case "area": return area;
      case "pic": return pill(arg);
      case "price": return priceOf(m, arg);
      case "range": return range(dishes(m, arg));
      case "count": return String(dishes(m, arg).length || "");
      case "list": return dishes(m, arg).map((d) => `${d.name} ${money(d.price)}`).join(", ");
      case "desc": return dishes(m, arg)[0]?.description ?? "";
      default: throw new Error(`Unknown copy token {${token}} in sites/${SITE.slug}/site.json`);
    }
  };
  const t = (value: string | string[]) => fill(value, resolver);
  return Object.assign(t, { faqs: (faqs: Site["faq"]["faqs"]): Faq[] => faqs.map((f) => ({ q: t(f.q), a: t(f.a) })) });
};

const NO_MENU = `<p class="lead">Our live menu is loading. Please call <a href="tel:${BIZ.phone}">${BIZ.phoneDisplay}</a> for dishes and prices.</p>`;

const table = (caption: string, list: PublicDish[]) =>
  list.length
    ? `<table class="dishes rv"><caption>${esc(caption)}</caption><thead><tr><th scope="col">Dish</th><th scope="col">What is on it</th><th scope="col">Price</th><th scope="col">Order</th></tr></thead><tbody>${list.map((d) => `<tr><th scope="row">${esc(d.name)}</th><td class="desc">${esc(d.description)}</td><td class="p">${money(d.price)}</td><td class="a">${addBtn(d)}</td></tr>`).join("")}</tbody></table>`
    : NO_MENU;

/** The dish's own Square photo, so a new photo in the POS shows up here. */
const squareMedia = (d: PublicDish, sizes: string, tag?: string) => {
  const at = (w: number) => esc(d.image!.replace("/thumb/240/", `/thumb/${w}/`));
  return `<div class="media">${tag ? `<span class="tag">${tag}</span>` : ""}<img src="${at(480)}" srcset="${[240, 480, 720].map((w) => `${at(w)} ${w}w`).join(", ")}" sizes="${sizes}" width="720" height="720" alt="${esc(`${d.name} at ${BIZ.name}`)}" loading="lazy" decoding="async"></div>`;
};

const dishCard = (d: PublicDish, sizes: string, i = 0, h = "h3", square = false) =>
  `<article class="card rv${i ? ` d${Math.min(i, 3)}` : ""}">${square && d.image ? squareMedia(d, sizes, money(d.price)) : media(d.photo!, sizes, { alt: `${d.name} at ${BIZ.name}`, tag: money(d.price) })}<${h} class="cname">${esc(d.name)}</${h}>${addBtn(d)}</article>`;

const actions = (secondary: [string, string] = ["/full-menu", "See the menu"]) =>
  `<div class="actions">${orderBtn()}${btn(secondary[0], secondary[1], "oat")}</div>`;

const crumbs = (name: string) => `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span>${esc(name)}</span></nav>`;

/** Inner page hero: oversized H1, then lead and actions on one row. */
const phead = (o: { crumb?: string; eyebrow?: string; h1: string; lead: string; extra?: string }) =>
  `<section class="wrap phead">${o.crumb ? crumbs(o.crumb) : ""}${status()}<h1>${o.h1}</h1><div class="meta"><p class="lead">${o.lead}</p>${o.extra ?? actions()}</div></section>`;

const STRIP_SIZES = "(min-width:900px) 26vw, 74vw";
/** Staggered photo strip under an inner hero: lead photo, then dishes with their live prices. */
const strip = (lead: PhotoKey, list: PublicDish[], extra: PhotoKey[] = []) => {
  const items = [
    `<figure class="card">${media(lead, "(min-width:900px) 32vw, 74vw", { eager: true })}</figure>`,
    ...list.filter((d) => d.photo && d.photo !== lead).slice(0, 3).map((d, i) => dishCard(d, STRIP_SIZES, i + 1, "h2")),
    ...extra.map((k, i) => `<figure class="card rv d${i + 1}">${media(k, STRIP_SIZES)}</figure>`),
  ].slice(0, 4);
  return `<section class="wrap strip"><div class="rail${items.length === 3 ? " n3" : ""}">${items.join("")}</div></section>`;
};
const stripPreload = (key: PhotoKey) => [{ key, sizes: "(min-width:900px) 32vw, 74vw" }];

/* ---------- loyalty (off until loyalty.enabled and Kian supplies data) ---------- */
// Empty mounts only. No points, numbers or promises are written here.
const pointsSlot = (context: string) => (loyaltyOn() && KIAN ? `<p data-kian-points="${KIAN.slug}" data-kian-context="${context}" hidden></p>` : "");
const rewards = () =>
  loyaltyOn() && KIAN
    ? `<section class="sec oat" id="rewards"><div class="wrap"><div class="shead"><div><p class="eyebrow">Loyalty</p><h2>Rewards</h2></div></div><div data-kian-rewards="${KIAN.slug}"></div></div></section>\n`
    : "";

/* ---------- Kian embed ---------- */
const kianSlot = () => {
  if (!kianOn() || !KIAN) return `<div data-kian-slot="booking-phone" hidden></div>`;
  const label = KIAN.flow === "waitlist" ? "Join the waitlist" : "Reserve a table";
  const second = SITE.kian?.secondaryLabel;
  return `<div data-kian-slot="booking-phone" class="actions" style="margin-top:14px;align-items:center">${btn(KIAN.action, label, "", ' rel="noopener"')}${second ? `<a href="${KIAN.page}" rel="noopener" style="padding:12px 6px;font-weight:600">${second}</a>` : ""}<script src="https://app.kian.kaiviu.com/embed.js" data-slug="${KIAN.slug}" data-flow="${KIAN.flow}" data-font="inherit" data-mode="float" data-accent="${SITE.theme.colors.ink}" async></script>${pointsSlot("booking")}</div>`;
};

const visitBlock = (h: "h1" | "h2" = "h2", title = SITE.visit.heading) => on.visit ? `<section class="sec white" id="visit"><div class="wrap split">
<div class="rv">${media(SITE.visit.photo, "(min-width:960px) 46vw, 100vw")}</div>
<div><p class="eyebrow">Visit</p><${h} class="addr">${title}</${h}><p class="lead" style="margin-top:22px">${copy()(SITE.visit.lead)}</p>${hoursTable()}
<div class="actions">${btn(BIZ.maps, "Get directions", "", ' rel="noopener"')}${btn(`tel:${BIZ.phone}`, `Call ${BIZ.phoneDisplay}`, "oat")}</div>
<!-- KIAN SLOT: booking and phone integration mounts here. Empty and hidden unless KIAN_EMBED=on. -->
${kianSlot()}</div></div></section>` : "";

const moreLinks = (self: string) => `<nav class="links" aria-label="More of the menu">${SITE.nav.more.filter(([h]) => h !== self).map(([h, t]) => `<a href="${h}">${t}</a>`).join("")}</nav>`;

const qaSection = (title: string, faqs: Faq[], self: string) =>
  on.faq ? `<section class="sec"><div class="wrap faqgrid"><div><p class="eyebrow">Good to know</p><h2 style="margin-top:18px">${title}</h2>${moreLinks(self)}</div>${faqHtml(faqs)}</div></section>` : "";

const facts = () =>
  `<div class="wrap"><dl class="facts"><div><dt>Address</dt><dd><a href="${BIZ.maps}" rel="noopener">${ADDRESS_LINE}</a></dd></div><div><dt>Hours</dt><dd>${hoursShort(" &middot; ")}</dd></div><div><dt>Phone</dt><dd><a href="tel:${BIZ.phone}">${BIZ.phoneDisplay}</a></dd></div></dl></div>`;

// Owner provided quotes only; the section ships off.
const reviews = () =>
  reviewsOn()
    ? `<section class="sec oat"><div class="wrap"><div class="shead"><div><p class="eyebrow">In their words</p><h2>Guests</h2></div></div><div class="quotes">${SITE.reviews.map((r) => `<figure><blockquote>${esc(r.quote)}</blockquote><figcaption>${esc(r.name)}, ${esc(r.source)}</figcaption></figure>`).join("")}</div></div></section>\n`
    : "";

/* ---------- home ---------- */
/** A row bound to a dish shows that dish's Square photo; the static photo covers a missing dish or image. */
const rowMedia = (menu: MenuSection[], r: Site["home"]["index"]["rows"][number], sizes: string) => {
  const d = r.dish ? pick(menu, [r.dish])[0] : undefined;
  return d?.image ? squareMedia(d, sizes) : media(r.photo, sizes);
};

export function home(menu: MenuSection[]): string {
  const h = SITE.home;
  const t = copy(menu);
  const award = awardOn() ? SITE.awards[0] : null;
  const marquee = h.marquee && on.marquee ? dishes(menu, h.marquee.set) : [];
  const strip = h.marquee ? new RegExp(`${h.marquee.strip}$`, "i") : null;
  const names = marquee.slice(0, 10).map((d) => `<span>${esc(strip ? d.name.replace(strip, "") : d.name)}</span>`).join("");
  const featured = pick(menu, h.featured.dishes).filter((d) => d.photo);
  const actionsRow = `<div class="actions">${orderBtn("light")}${btn("/full-menu", "See the menu", "glass")}</div>`;
  const top = on.hero
    ? `<section class="hero">${heroPicture(h.heroTall, h.heroWide)}<div class="wrap in">
<div>${status()}<h1>${h.h1}</h1></div>
<div class="foot"><div><p class="lead">${t(h.lead)}</p>${actionsRow}</div>${award ? `
<div class="laurel"><img src="${award.image}" width="${award.w}" height="${award.h}" alt="" loading="lazy" decoding="async"><span>${award.by}, ${award.year}. ${award.line}</span></div>` : ""}</div>
</div></section>`
    : phead({ h1: h.h1, lead: t(h.lead) });
  const blocks = [
    top,
    facts(),
    on.statement ? `<section class="sec"><div class="wrap intro">
<p class="statement rv">${t(h.statement)}</p>${award ? `
<div class="rv d1">${awardCard()}</div>` : ""}
</div></section>` : "",
    names ? `<div class="marquee" aria-hidden="true"><div>${names}${names}</div></div>` : "",
    on.featured ? `<section class="sec"><div class="wrap">
<div class="shead"><div><p class="eyebrow">${h.featured.eyebrow}</p><h2>${h.featured.h2}</h2><p class="lead">${t(h.featured.lead)}</p></div>${h.featured.button ? btn(h.featured.button[0], h.featured.button[1], "oat") : ""}</div>
<div class="rail stagger">${featured.map((d, i) => dishCard(d, "(min-width:900px) 23vw, 76vw", i, "h3", h.featured.squarePhotos.includes(d.name.toLowerCase()))).join("")}</div>
</div></section>` : "",
    on.index ? `<section class="sec oat"><div class="wrap">
<div class="shead"><div><p class="eyebrow">${h.index.eyebrow}</p><h2>${h.index.h2}</h2></div></div>
<ul class="index">${h.index.rows.map((r, i) => `<li class="rv"><a href="${r.href}"><span class="n">0${i + 1}</span><h3>${r.title}</h3><p>${t(r.text)}</p>${rowMedia(menu, r, "(min-width:900px) 220px, 84px")}</a></li>`).join("")}</ul>
</div></section>` : "",
    on.story ? `<section class="dark"><div class="band">${img(h.story.photo, "100vw")}</div><div class="wrap sec split">
<div><p class="eyebrow">${h.story.eyebrow}</p><h2 style="margin-top:18px">${h.story.h2}</h2></div>
<div class="rv"><p class="lead">${t(h.story.text)}</p><div class="actions">${btn(h.story.button[0], h.story.button[1], "light")}</div></div>
</div></section>` : "",
  ];
  return render({
    path: "/",
    over: on.hero,
    title: h.title,
    description: t(h.description),
    preload: on.hero ? [{ key: h.heroTall, sizes: "100vw", media: "(max-width:899px)" }, { key: h.heroWide, sizes: "100vw", media: "(min-width:900px)" }] : [],
    body: `${blocks.filter(Boolean).join("\n")}\n${reviews()}${rewards()}${visitBlock()}`,
  });
}

/* ---------- full menu ---------- */
export function fullMenu(menu: MenuSection[]): string {
  const id = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const photo = (d: PublicDish) => {
    const p = d.image ? null : d.photo ? PHOTOS[d.photo] : null;
    const src = d.image ?? (p ? `${SITE.photoBase}/${d.photo}-${p.widths[0]}.webp` : null);
    return src ? `<img src="${esc(src)}" width="240" height="${p ? Math.round((240 * p.h) / p.w) : 240}" alt="${esc(d.name)}" loading="lazy" decoding="async">` : "";
  };
  const dish = (d: PublicDish) => {
    const pic = photo(d);
    return `<article class="dish${pic ? " pic" : ""}">${pic}<h3>${esc(d.name)}</h3><span class="price">${money(d.price)}</span>${d.description ? `<p>${esc(d.description)}</p>` : ""}${addBtn(d)}</article>`;
  };
  const f = SITE.fullMenu;
  const t = copy(menu);
  return render({
    path: "/full-menu",
    crumb: "Menu",
    title: f.title,
    description: t(f.description),
    extraLd: menu.length ? [menuLd(menu)] : [],
    body: `${phead({ crumb: "Menu", h1: f.h1, lead: t(f.lead), extra: actions(["/visit", "Hours and location"]) })}
<nav class="chips" aria-label="Menu sections"><div class="wrap">${menu.map((s) => `<a href="#${id(s.name)}">${esc(s.name)}</a>`).join("")}</div></nav>
<div class="wrap" style="padding-bottom:clamp(80px,9vw,140px)">${menu.length ? menu.map((s) => `<section class="msec" id="${id(s.name)}"><header><h2>${esc(s.name)}</h2><span class="count">${s.dishes.length} ${s.dishes.length === 1 ? "item" : "items"}</span></header><div class="list">${s.dishes.map(dish).join("")}</div></section>`).join("") : NO_MENU}${moreLinks("/full-menu")}</div>`,
  });
}

/* ---------- food category pages ---------- */
export function category(c: Site["categories"][number], menu: MenuSection[]): string {
  const t = copy(menu);
  const faqs = t.faqs(c.faqs);
  const listed = c.tables.map(([name, set]) => ({ name, dishes: dishes(menu, set) })).filter((s) => s.dishes.length);
  return render({
    path: c.path, crumb: c.crumb, title: c.title, description: t(c.description), faqs: on.faq ? faqs : [],
    extraLd: listed.length ? [menuLd(listed, c.path, `${c.crumb} at ${BIZ.name}, ${PRIMARY.area}`)] : [],
    preload: stripPreload(c.photo),
    body: `${phead({ crumb: c.crumb, h1: c.h1, lead: t(c.lead) })}
${strip(c.photo, pick(menu, c.featured), c.stripExtra)}
${facts()}
<section class="sec"><div class="wrap"><div class="shead"><div><p class="eyebrow">On the menu</p><h2>Dishes <em>and prices</em></h2></div>${btn("/full-menu", "Full menu", "oat")}</div><div class="tables">${c.tables.map(([cap, set]) => table(cap, dishes(menu, set))).join("")}</div></div></section>
<section class="sec dark"><div class="wrap split flip"><div class="rv">${media(c.story.photo, "(min-width:960px) 46vw, 100vw")}</div><div><h2>${c.story.h2}</h2><p class="lead" style="margin-top:24px">${t(c.story.text)}</p><div class="actions">${orderBtn("light")}${btn("/visit", "Hours and location", "glass")}</div></div></div></section>
${qaSection(c.faqTitle, faqs, c.path)}
${visitBlock()}`,
  });
}

/* ---------- location pages, one per store ---------- */
export function location(l: Location): string {
  const place = `${l.area}, ${l.address.city}`;
  const cta = primaryCta(l);
  const others = LOCATIONS.filter((o) => o !== l);
  const orderHere = l.orderUrl ? btn(l.orderUrl, SITE.order.label, "", ' rel="noopener"') : orderBtn();
  return render({
    path: locationPath(l), crumb: l.area, location: l,
    title: `${BIZ.name} ${place}: Address, Hours and Order`,
    description: `${BIZ.name} at ${addressLine(l)}. ${hoursSentence(l.hours)}. Phone ${l.phoneDisplay}.`,
    body: `<section class="wrap phead">${crumbs(l.area)}${status(l.hours)}<h1>${esc(BIZ.name)} in <em>${esc(place)}</em></h1><div class="meta"><p class="lead">${addressLine(l)}. ${hoursShort(", ", l.hours)}.</p><div class="actions">${btn(cta.href, cta.label, "", cta.attrs)}${cta.short === "Order" ? "" : orderHere}${btn("/full-menu", "See the menu", "oat")}</div></div></section>
<section class="sec white"><div class="wrap split"><div class="rv">${media(l.photo, "(min-width:960px) 46vw, 100vw")}</div>
<div><p class="eyebrow">Visit</p><h2 class="addr">${esc(l.area)}</h2><p class="lead" style="margin-top:22px">${addressLine(l)}${l.address.note ? `, ${l.address.note}` : ""}.</p>${hoursTable(l.hours)}
<div class="actions">${btn(l.maps, "Get directions", "", ' rel="noopener"')}${btn(`tel:${l.phone}`, `Call ${l.phoneDisplay}`, "oat")}</div></div></div></section>
<section class="sec"><div class="wrap">${others.length ? `<h2>Other <em>locations</em></h2><nav class="links" aria-label="Other locations">${others.map((o) => `<a href="${locationPath(o)}">${o.area}, ${o.address.city}</a>`).join("")}</nav>` : ""}${moreLinks("")}</div></section>`,
  });
}

/* ---------- story, visit, faq, gallery, legal, areas ---------- */
export function about(): string {
  const a = SITE.about;
  const t = copy();
  const chapter = (c: Site["about"]["chapters"][number]) =>
    `<section class="sec${c.tone ? ` ${c.tone}` : ""}"><div class="wrap split${c.flip ? " flip" : ""}"><div class="rv">${media(c.photo, "(min-width:960px) 46vw, 100vw", c.wide ? { cls: "wide" } : {})}</div><div><p class="eyebrow">${c.eyebrow}</p><h2 style="margin-top:18px">${c.h2}</h2><p class="lead" style="margin-top:24px">${t(c.text)}</p>${c.actions ? actions() : ""}</div></div></section>`;
  return render({
    path: "/about", crumb: a.crumb,
    title: a.title,
    description: t(a.description),
    preload: stripPreload(a.photo),
    body: `${phead({ crumb: a.crumb, h1: a.h1, lead: t(a.lead) })}
${strip(a.photo, [], a.stripExtra)}
${a.chapters.map(chapter).join("\n")}
${visitBlock()}`,
  });
}

export function visit(): string {
  const t = copy();
  const faqs = t.faqs(SITE.visit.faqs);
  return render({
    path: "/visit", crumb: "Hours and location", faqs: on.faq ? faqs : [],
    title: SITE.visit.title,
    description: t(SITE.visit.description),
    body: `<div class="wrap" style="padding-top:clamp(28px,5vw,64px)">${crumbs("Hours and location")}${status()}</div>${visitBlock("h1", "Hours and location").replace('class="sec white"', 'class="sec white" style="padding-top:40px;background:var(--paper)"')}${qaSection(SITE.visit.faqTitle, faqs, "/visit")}`,
  });
}

export function faq(menu: MenuSection[]): string {
  const t = copy(menu);
  const faqs = t.faqs(SITE.faq.faqs);
  return render({
    path: "/faq", crumb: "Questions", faqs,
    title: SITE.faq.title,
    description: t(SITE.faq.description),
    body: `${phead({ crumb: "Questions", h1: SITE.faq.h1, lead: t(SITE.faq.lead), extra: `<div class="actions">${btn(`tel:${BIZ.phone}`, `Call ${BIZ.phoneDisplay}`)}${btn("/visit", "Hours and location", "oat")}</div>` })}
<section class="wrap narrow" style="padding-bottom:clamp(80px,9vw,140px)">${faqHtml(faqs)}${moreLinks("/faq")}</section>`,
  });
}

export function gallery(): string {
  const g = SITE.gallery;
  return render({
    path: "/gallery", crumb: g.crumb,
    title: g.title,
    description: copy()(g.description),
    preload: [{ key: g.photos[0], sizes: "(min-width:900px) 31vw, 47vw" }],
    body: `${phead({ crumb: g.crumb, h1: g.crumb, lead: copy()(g.lead) })}
<section class="wrap" style="padding-bottom:clamp(80px,9vw,140px)"><div class="masonry">${g.photos.map((k, i) => `<figure>${media(k, "(min-width:900px) 31vw, 47vw", { eager: i === 0 })}</figure>`).join("")}</div>${actions()}</section>`,
  });
}

export function legal(kind: "privacy" | "terms"): string {
  const name = kind === "privacy" ? "Privacy Policy" : "Terms of Service";
  return render({
    path: `/${kind}`, noindex: true, title: `${name} | ${BIZ.name}`, description: `${name} for the ${BIZ.name} website and restaurant.`,
    body: `<section class="sec"><div class="wrap narrow prose">${readSiteFile(`${kind}.html`)}</div></section>`,
  });
}

export function area(slug: string, menu: MenuSection[]): string | null {
  const a: Area | undefined = AREAS.find((x) => x.slug === slug);
  if (!a) return null;
  const c = SITE.areas;
  const t = copy(menu, a.name);
  const list = pick(menu, c.dishes);
  const faqs: Faq[] = a.indexed && on.faq ? [{ q: t(c.faqQuestion), a: a.route! }, ...t.faqs(SITE.visit.faqs.slice(0, 1))] : [];
  const page: Page = {
    path: `/near/${a.slug}`, crumb: `Near ${a.name}`, noindex: !a.indexed, faqs,
    title: t(c.title),
    description: t(c.description),
    preload: stripPreload(c.photo),
    body: `${phead({ crumb: `Near ${a.name}`, h1: fill(c.h1, () => esc(a.name)), lead: `${a.route ?? t(c.fallbackLead)}`, extra: `<div class="actions">${btn(BIZ.maps, "Get directions", "", ' rel="noopener"')}${orderBtn("oat")}</div>` })}
${strip(c.photo, list)}
<section class="sec" style="padding-top:0"><div class="wrap">${table(c.tableCaption, list)}${moreLinks("")}</div></section>${visitBlock()}`,
  };
  return render(page);
}

export function notFound(): string {
  return render({
    path: "/404", noindex: true, title: `Page Not Found | ${BIZ.name}`, description: "That page does not exist.",
    body: `${phead({ h1: SITE.notFound.h1, lead: SITE.notFound.lead })}`,
  });
}
