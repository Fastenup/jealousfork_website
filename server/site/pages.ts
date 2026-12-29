import { AREAS, ADDRESS_LINE, AWARD, BIZ, HOURS_SENTENCE, KIAN, type Area } from "./data";
import { awardCard, btn, esc, faqHtml, heroPicture, hoursTable, img, kianOn, media, menuLd, money, render, status, type Faq, type Page } from "./layout";
import type { MenuSection, PublicDish } from "./menu";
import { PHOTOS, type PhotoKey } from "./photos";
import { LEGAL } from "./legal";

/* ---------- menu helpers ---------- */
const section = (m: MenuSection[], key: string) => m.find((s) => s.key === key)?.dishes ?? [];
const pick = (m: MenuSection[], names: string[]) => {
  const all = m.flatMap((s) => s.dishes);
  return names.map((n) => all.find((d) => d.name.toLowerCase() === n)).filter((d): d is PublicDish => !!d);
};
const range = (d: PublicDish[]) => (d.length ? `${money(Math.min(...d.map((x) => x.price)))} to ${money(Math.max(...d.map((x) => x.price)))}` : "");
const priceOf = (m: MenuSection[], name: string) => { const d = pick(m, [name])[0]; return d ? money(d.price) : ""; };

const NO_MENU = `<p class="lead">Our live menu is loading. Please call <a href="tel:${BIZ.phone}">${BIZ.phoneDisplay}</a> for dishes and prices.</p>`;

const table = (caption: string, dishes: PublicDish[]) =>
  dishes.length
    ? `<table class="dishes rv"><caption>${esc(caption)}</caption><thead><tr><th scope="col">Dish</th><th scope="col">What is on it</th><th scope="col">Price</th></tr></thead><tbody>${dishes.map((d) => `<tr><th scope="row">${esc(d.name)}</th><td class="desc">${esc(d.description)}</td><td class="p">${money(d.price)}</td></tr>`).join("")}</tbody></table>`
    : NO_MENU;

const dishCard = (d: PublicDish, sizes: string, i = 0, h = "h3") =>
  `<article class="card rv${i ? ` d${Math.min(i, 3)}` : ""}">${media(d.photo!, sizes, { alt: `${d.name} at Jealous Fork`, tag: money(d.price) })}<${h} class="cname">${esc(d.name)}</${h}></article>`;

const actions = (secondary: [string, string] = ["/full-menu", "See the menu"]) =>
  `<div class="actions">${btn("/order", "Order online")}${btn(secondary[0], secondary[1], "oat")}</div>`;

const crumbs = (name: string) => `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span>${esc(name)}</span></nav>`;

/** Inner page hero: oversized H1, then lead and actions on one row. */
const phead = (o: { crumb?: string; eyebrow?: string; h1: string; lead: string; extra?: string }) =>
  `<section class="wrap phead">${o.crumb ? crumbs(o.crumb) : ""}${status()}<h1>${o.h1}</h1><div class="meta"><p class="lead">${o.lead}</p>${o.extra ?? actions()}</div></section>`;

const STRIP_SIZES = "(min-width:900px) 26vw, 74vw";
/** Staggered photo strip under an inner hero: lead photo, then dishes with their live prices. */
const strip = (lead: PhotoKey, dishes: PublicDish[], extra: PhotoKey[] = []) => {
  const items = [
    `<figure class="card">${media(lead, "(min-width:900px) 32vw, 74vw", { eager: true })}</figure>`,
    ...dishes.filter((d) => d.photo && d.photo !== lead).slice(0, 3).map((d, i) => dishCard(d, STRIP_SIZES, i + 1, "h2")),
    ...extra.map((k, i) => `<figure class="card rv d${i + 1}">${media(k, STRIP_SIZES)}</figure>`),
  ].slice(0, 4);
  return `<section class="wrap strip"><div class="rail${items.length === 3 ? " n3" : ""}">${items.join("")}</div></section>`;
};
const stripPreload = (key: PhotoKey) => [{ key, sizes: "(min-width:900px) 32vw, 74vw" }];

const kianSlot = () =>
  kianOn()
    ? `<div data-kian-slot="booking-phone" class="actions" style="margin-top:14px;align-items:center">${btn(KIAN.waitlist, "Join the waitlist", "", ' rel="noopener"')}<a href="${KIAN.page}" rel="noopener" style="padding:12px 6px;font-weight:600">Order ahead with Kian</a><script src="${KIAN.embed}" data-restaurant="${KIAN.slug}" data-mode="float" data-label="Join the waitlist" data-title="Join the waitlist" data-accent="#0f0e0c" async></script></div>`
    : `<div data-kian-slot="booking-phone" hidden></div>`;

const visitBlock = (h: "h1" | "h2" = "h2", title = "Find the neon script on SW 42nd St") => `<section class="sec white" id="visit"><div class="wrap split">
<div class="rv">${media("storefront", "(min-width:960px) 46vw, 100vw")}</div>
<div><p class="eyebrow">Visit</p><${h} class="addr">${title}</${h}><p class="lead" style="margin-top:22px">${ADDRESS_LINE}, one block south of Bird Road in the Kendall area. Order at the counter or from your table.</p>${hoursTable()}
<div class="actions">${btn(BIZ.maps, "Get directions", "", ' rel="noopener"')}${btn(`tel:${BIZ.phone}`, `Call ${BIZ.phoneDisplay}`, "oat")}</div>
<!-- KIAN SLOT: booking and phone integration mounts here. Empty and hidden unless KIAN_EMBED=on. -->
${kianSlot()}</div></div></section>`;

const MORE: [string, string][] = [["/breakfast-near-me", "Breakfast"], ["/brunch", "Brunch"], ["/pancakes", "Pancakes"], ["/sandwiches", "Sandwiches"], ["/burgers", "Burgers"], ["/full-menu", "Full menu"]];
const moreLinks = (self: string) => `<nav class="links" aria-label="More of the menu">${MORE.filter(([h]) => h !== self).map(([h, t]) => `<a href="${h}">${t}</a>`).join("")}</nav>`;

const qaSection = (title: string, faqs: Faq[], self: string) =>
  `<section class="sec"><div class="wrap faqgrid"><div><p class="eyebrow">Good to know</p><h2 style="margin-top:18px">${title}</h2>${moreLinks(self)}</div>${faqHtml(faqs)}</div></section>`;

const facts = () =>
  `<div class="wrap"><dl class="facts"><div><dt>Address</dt><dd><a href="${BIZ.maps}" rel="noopener">${ADDRESS_LINE}</a></dd></div><div><dt>Hours</dt><dd>Tue to Thu 9 to 2 &middot; Fri to Sun 9 to 3 &middot; Mon closed</dd></div><div><dt>Phone</dt><dd><a href="tel:${BIZ.phone}">${BIZ.phoneDisplay}</a></dd></div></dl></div>`;

const openFaq: Faq = { q: "When is Jealous Fork open?", a: `${HOURS_SENTENCE}.` };
const whereFaq: Faq = { q: "Where is Jealous Fork?", a: `${ADDRESS_LINE}, in the Kendall area of Miami, one block south of Bird Road. Phone ${BIZ.phoneDisplay}.` };
const orderFaq: Faq = { q: "Can I order online?", a: "Yes. Order for pickup or delivery on this website during opening hours." };

const pill = (key: PhotoKey) => `<span class="pic">${img(key, "120px", { alt: "" })}</span>`;

/* ---------- home ---------- */
export function home(menu: MenuSection[]): string {
  const pancakes = section(menu, "award-winning pancakes");
  const burger = priceOf(menu, "the classic burger");
  const rows: [string, string, PhotoKey, string][] = [
    ["/breakfast-near-me", "Breakfast", "breakfastsandwich", "Breakfast sandwiches, eggs and coffee from 9 AM."],
    ["/brunch", "Brunch", "burrata", "Shared plates, pancakes and drinks."],
    ["/sandwiches", "Sandwiches", "steak", "Steak sandwich, French toast and more."],
    ["/burgers", "Burgers", "bar", burger ? `The Classic Burger, ${burger}, served during the day.` : "The Classic Burger, served during the day."],
  ];
  const featured = pick(menu, ["lemon curd and blueberry pancake", "chocolate oreo chip pancake", "viking telle pancake", "chicken thigh high pancake"]);
  const names = pancakes.slice(0, 10).map((d) => `<span>${esc(d.name.replace(/ pancake$/i, ""))}</span>`).join("");
  return render({
    path: "/",
    over: true,
    title: "Jealous Fork | Pancake Brunch in Kendall, Miami",
    description: `Pancake stacks, breakfast, brunch, sandwiches and burgers at ${ADDRESS_LINE}. Menu with prices, hours and online ordering.`,
    preload: [{ key: "herotall", sizes: "100vw", media: "(max-width:899px)" }, { key: "herowide", sizes: "100vw", media: "(min-width:900px)" }],
    body: `<section class="hero">${heroPicture("herotall", "herowide")}<div class="wrap in">
<div>${status()}<h1>Pancakes worth <em>being jealous of</em></h1></div>
<div class="foot"><div><p class="lead">Breakfast, brunch and lunch in Kendall, Miami. Thick pancake stacks, savory plates and coffee.</p><div class="actions">${btn("/order", "Order online", "light")}${btn("/full-menu", "See the menu", "glass")}</div></div>
<div class="laurel"><img src="/img/jf/award-tl-2023.webp" width="360" height="344" alt="" loading="lazy" decoding="async"><span>${AWARD.by}, ${AWARD.year}. ${AWARD.line}</span></div></div>
</div></section>
${facts()}
<section class="sec"><div class="wrap intro">
<p class="statement rv">A breakfast, brunch ${pill("latte")} and lunch restaurant at 14417 SW 42nd St. <span>Thick pancake stacks ${pill("oreo")} savory plates and coffee, Tuesday through Sunday.</span></p>
<div class="rv d1">${awardCard()}</div>
</div></section>
${names ? `<div class="marquee" aria-hidden="true"><div>${names}${names}</div></div>` : ""}
<section class="sec"><div class="wrap">
<div class="shead"><div><p class="eyebrow">From the griddle</p><h2>The pancakes</h2><p class="lead">${pancakes.length ? `Sweet and savory stacks, ${range(pancakes)}.` : "Sweet and savory stacks."}</p></div>${btn("/pancakes", "All pancakes", "oat")}</div>
<div class="rail stagger">${featured.filter((d) => d.photo).map((d, i) => dishCard(d, "(min-width:900px) 23vw, 76vw", i)).join("")}</div>
</div></section>
<section class="sec oat"><div class="wrap">
<div class="shead"><div><p class="eyebrow">Beyond the stack</p><h2>Breakfast, brunch <em>and lunch</em></h2></div></div>
<ul class="index">${rows.map(([h, t, p, d], i) => `<li class="rv"><a href="${h}"><span class="n">0${i + 1}</span><h3>${t}</h3><p>${d}</p>${media(p, "(min-width:900px) 220px, 84px")}</a></li>`).join("")}</ul>
</div></section>
<section class="dark"><div class="band">${img("truckwide", "100vw")}</div><div class="wrap sec split">
<div><p class="eyebrow">Our story</p><h2 style="margin-top:18px">It started in a <em>black food truck</em></h2></div>
<div class="rv"><p class="lead">Joaquin Ortiz and Henrik Telle began Jealous Fork as a pancake truck, then opened the restaurant in Kendall.</p><div class="actions">${btn("/about", "Read the story", "light")}</div></div>
</div></section>
${visitBlock()}`,
  });
}

/* ---------- full menu ---------- */
export function fullMenu(menu: MenuSection[]): string {
  const id = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const dish = (d: PublicDish) =>
    `<article class="dish${d.photo ? " pic" : ""}">${d.photo ? `<img src="/img/jf/${d.photo}-240.webp" width="240" height="${Math.round((240 * PHOTOS[d.photo].h) / PHOTOS[d.photo].w)}" alt="${esc(d.name)}" loading="lazy" decoding="async">` : ""}<h3>${esc(d.name)}</h3><span class="price">${money(d.price)}</span>${d.description ? `<p>${esc(d.description)}</p>` : ""}</article>`;
  return render({
    path: "/full-menu",
    crumb: "Menu",
    title: "Menu and Prices | Jealous Fork, Kendall Miami",
    description: "The full Jealous Fork menu with prices: pancakes, breakfast, brunch, sandwiches, coffee and drinks. Order online for pickup or delivery.",
    extraLd: menu.length ? [menuLd(menu)] : [],
    body: `${phead({ crumb: "Menu", h1: "Menu and prices", lead: "Pulled from our point of sale, so the dishes and prices match what we are selling. Prices are in US dollars before tax.", extra: actions(["/visit", "Hours and location"]) })}
<nav class="chips" aria-label="Menu sections"><div class="wrap">${menu.map((s) => `<a href="#${id(s.name)}">${esc(s.name)}</a>`).join("")}</div></nav>
<div class="wrap" style="padding-bottom:clamp(80px,9vw,140px)">${menu.length ? menu.map((s) => `<section class="msec" id="${id(s.name)}"><header><h2>${esc(s.name)}</h2><span class="count">${s.dishes.length} ${s.dishes.length === 1 ? "item" : "items"}</span></header><div class="list">${s.dishes.map(dish).join("")}</div></section>`).join("") : NO_MENU}${moreLinks("/full-menu")}</div>`,
  });
}

/* ---------- keyword pages ---------- */
interface Cluster {
  path: string; crumb: string; title: string; description: string; h1: string; photo: PhotoKey; stripExtra?: PhotoKey[];
  lead: string; featured: PublicDish[]; tables: [string, PublicDish[]][]; story: { h2: string; text: string; photo: PhotoKey }; faqTitle: string; faqs: Faq[];
}

const cluster = (c: Cluster) =>
  render({
    path: c.path, crumb: c.crumb, title: c.title, description: c.description, faqs: c.faqs,
    preload: stripPreload(c.photo),
    body: `${phead({ crumb: c.crumb, h1: c.h1, lead: c.lead })}
${strip(c.photo, c.featured, c.stripExtra)}
${facts()}
<section class="sec"><div class="wrap"><div class="shead"><div><p class="eyebrow">On the menu</p><h2>Dishes <em>and prices</em></h2></div>${btn("/full-menu", "Full menu", "oat")}</div><div class="tables">${c.tables.map(([cap, d]) => table(cap, d)).join("")}</div></div></section>
<section class="sec dark"><div class="wrap split flip"><div class="rv">${media(c.story.photo, "(min-width:960px) 46vw, 100vw")}</div><div><h2>${c.story.h2}</h2><p class="lead" style="margin-top:24px">${c.story.text}</p><div class="actions">${btn("/order", "Order online", "light")}${btn("/visit", "Hours and location", "glass")}</div></div></div></section>
${qaSection(c.faqTitle, c.faqs, c.path)}
${visitBlock()}`,
  });

export function breakfast(menu: MenuSection[]): string {
  const plates = pick(menu, ["the breakfast sandwich", "bulls eye breakfast", "cowboy breakfast", "pan perdu (french toast)", "to die for traditional pancake"]);
  const coffee = pick(menu, ["cafe con leche", "cortadito", "espresso", "americano", "cappuccino", "orange juice"]);
  return cluster({
    path: "/breakfast-near-me", crumb: "Breakfast",
    title: "Breakfast in Kendall, Miami From 9 AM | Jealous Fork",
    description: "Looking for breakfast near you in Kendall? Breakfast sandwiches, eggs, French toast, pancakes and cafe con leche, with prices and hours.",
    h1: "Breakfast in Kendall, <em>from 9 AM</em>", photo: "breakfastsandwich",
    lead: `Jealous Fork serves breakfast at ${ADDRESS_LINE}, Tuesday through Sunday from 9 AM.${plates.length ? ` Breakfast plates run ${range(plates)}.` : ""} Eat in, pick up or get delivery.`,
    featured: pick(menu, ["pan perdu (french toast)", "scrambled eggs", "to die for traditional pancake"]),
    tables: [["Breakfast plates", plates], ["Eggs and sides", [...section(menu, "eggs"), ...pick(menu, ["single bacon", "hash brown", "side fruit"])]], ["Coffee and juice", coffee]],
    story: { h2: "Coffee first, <em>then the griddle</em>", text: "Cafe con leche, cortadito, espresso drinks and matcha are on the menu all morning, next to eggs, French toast and pancakes.", photo: "latte" },
    faqTitle: "Breakfast questions",
    faqs: [
      { q: "What time does breakfast start?", a: `We open at 9 AM. ${HOURS_SENTENCE}.` },
      { q: "What is on the breakfast menu?", a: plates.length ? plates.map((d) => `${d.name} ${money(d.price)}`).join(", ") + "." : "Breakfast sandwiches, eggs, French toast and pancakes." },
      { q: "Do you serve French toast?", a: priceOf(menu, "pan perdu (french toast)") ? `Yes. It is listed as Pan Perdu, ${priceOf(menu, "pan perdu (french toast)")}, with creme anglaise and your choice of setup.` : "See the menu for current French toast." },
      whereFaq, orderFaq,
    ],
  });
}

export function brunch(menu: MenuSection[]): string {
  const share = section(menu, "starters & shareable");
  const drinks = pick(menu, ["bottomless mimosa", "pineapple orange mimosa", "sangria red", "michelada", "french 75 martini", "virgin pomegranate mojito"]);
  return cluster({
    path: "/brunch", crumb: "Brunch",
    title: "Brunch in Kendall, Miami | Jealous Fork",
    description: "Brunch near you in Kendall: shared plates, sweet and savory pancakes, mimosas and coffee. Menu with prices, weekend hours and directions.",
    h1: "Brunch in Kendall, <em>plates for the table</em>", photo: "burrata",
    lead: `Brunch at Jealous Fork means a few plates in the middle and a pancake stack each. We are at ${ADDRESS_LINE}, open until 3 PM Friday, Saturday and Sunday.${share.length ? ` Shared plates run ${range(share)}.` : ""}`,
    featured: pick(menu, ["bacon spindle", "lemon curd and blueberry pancake", "viking telle pancake"]),
    tables: [["Starters and shareable", share], ["Brunch drinks", drinks]],
    story: { h2: "Bring <em>the table</em>", text: "Brunch works best shared. You can book through Resy, and order at the counter or from your table.", photo: "room" },
    faqTitle: "Brunch questions",
    faqs: [
      { q: "What are the weekend brunch hours?", a: "Friday, Saturday and Sunday from 9 AM to 3 PM. Tuesday to Thursday from 9 AM to 2 PM. Closed Monday." },
      { q: "Do you take reservations for brunch?", a: "Reservations are handled through Resy and depend on availability." },
      { q: "Is there parking?", a: "Yes, the restaurant is in a shopping plaza with a parking lot in front, on SW 42nd St near SW 144th Ave." },
      { q: "Is there a bottomless mimosa?", a: priceOf(menu, "bottomless mimosa") ? `Yes, the bottomless mimosa is ${priceOf(menu, "bottomless mimosa")}.` : "Please call us for current drink offers." },
      whereFaq,
    ],
  });
}

export function pancakes(menu: MenuSection[]): string {
  const all = section(menu, "award-winning pancakes");
  return cluster({
    path: "/pancakes", crumb: "Pancakes",
    title: "Pancakes in Miami, Kendall: Menu and Prices | Jealous Fork",
    description: "Pancakes near you in Kendall: thick sweet and savory stacks including lemon curd blueberry, Oreo, banana walnut and smoked salmon. Prices listed.",
    h1: "Thick pancake stacks, <em>sweet or savory</em>", photo: "blueberry",
    lead: `Jealous Fork is a pancake restaurant at ${ADDRESS_LINE}.${all.length ? ` There are ${all.length} pancake items on the menu, ${range(all)}.` : ""} Lemon curd and blueberry, Oreo, smoked salmon and chicken are among them.`,
    featured: pick(menu, ["chocolate oreo chip pancake", "banana walnut pancake", "strawberry cheesecake pancake"]),
    tables: [["Every pancake on the menu", all]],
    story: { h2: "From <em>the griddle</em>", text: "Pancake stacks are what Jealous Fork started with on the food truck, and they still lead the menu.", photo: "flip" },
    faqTitle: "Pancake questions",
    faqs: [
      { q: "How much are pancakes at Jealous Fork?", a: all.length ? `Pancake items run ${range(all)} before tax.` : "See the menu for current prices." },
      { q: "Do you have a gluten free pancake?", a: priceOf(menu, "gluten free pancake") ? `Yes, a gluten free pancake is on the menu at ${priceOf(menu, "gluten free pancake")}. Tell us about any allergy before you order, because our kitchen also handles wheat.` : "Please call us about gluten free options." },
      { q: "Are there savory pancakes?", a: "Yes. The Viking Telle comes with smoked salmon and the Chicken Thigh High with chicken, corn and black bean salsa." },
      openFaq, whereFaq,
    ],
  });
}

export function sandwiches(menu: MenuSection[]): string {
  const all = [...section(menu, "sandwiches buns & bread")];
  return cluster({
    path: "/sandwiches", crumb: "Sandwiches",
    title: "Sandwiches in Kendall, Miami | Jealous Fork",
    description: "Sandwiches near you in Kendall: steak sandwich, breakfast sandwich, French toast and burgers, with prices, hours and online ordering.",
    h1: "Sandwiches, buns <em>and bread</em>", photo: "steak",
    lead: `Steak sandwich, breakfast sandwich, French toast and burgers at ${ADDRESS_LINE}.${all.length ? ` Prices run ${range(all)}.` : ""} Order ahead for pickup or delivery.`,
    featured: pick(menu, ["the breakfast sandwich", "pan perdu (french toast)"]),
    tables: [["Sandwiches, buns and bread", all]],
    story: { h2: "Start with <em>the steak sandwich</em>", text: "The steak sandwich comes with aged white Cheddar, fresh horseradish and spring greens.", photo: "door" },
    faqTitle: "Sandwich questions",
    faqs: [
      { q: "What sandwiches do you serve?", a: all.length ? all.map((d) => `${d.name} ${money(d.price)}`).join(", ") + "." : "See the menu for current sandwiches." },
      { q: "Can I pick up a sandwich for lunch?", a: "Yes. Order online during opening hours and pick it up at the restaurant. We close at 2 PM Tuesday to Thursday and 3 PM Friday to Sunday." },
      whereFaq,
    ],
  });
}

export function burgers(menu: MenuSection[]): string {
  const all = pick(menu, ["the classic burger", "plain cheese burger"]);
  const sides = pick(menu, ["side fries"]);
  return cluster({
    path: "/burgers", crumb: "Burgers",
    title: "Burgers in Kendall, Miami at Lunch | Jealous Fork",
    description: "A burger near you in Kendall: The Classic Burger with cheddar and That Secret sauce, served during daytime hours. Price and directions.",
    // No burger photo: the library has no picture of the Classic Burger, so the strip shows the room instead.
    h1: "A daytime burger <em>in Kendall</em>", photo: "bar", stripExtra: ["room", "door"],
    lead: `The Classic Burger${all[0] ? ` (${money(all[0].price)})` : ""} has cheddar, That Secret sauce, tomato, onion and spring greens. Served at ${ADDRESS_LINE} during opening hours, daytime only.`,
    featured: [],
    tables: [["Burgers", all], ["Add a side", sides]],
    story: { h2: "Lunch, <em>not late night</em>", text: "Our burgers are part of the daytime menu. We close at 2 PM Tuesday to Thursday and 3 PM Friday to Sunday.", photo: "matcha" },
    faqTitle: "Burger questions",
    faqs: [
      { q: "What is on the Classic Burger?", a: all[0]?.description ? `${all[0].description}.` : "Cheddar cheese, That Secret sauce, tomato, onion and spring greens." },
      { q: "Do you serve burgers for dinner?", a: "No. Burgers are served during our daytime hours only." },
      openFaq, whereFaq,
    ],
  });
}

/* ---------- story, visit, faq, gallery, legal, areas ---------- */
export function about(): string {
  return render({
    path: "/about", crumb: "Our story",
    title: "Our Story: From Food Truck to Kendall | Jealous Fork",
    description: "How Joaquin Ortiz and Henrik Telle took Jealous Fork from a pancake food truck to a restaurant on SW 42nd St in Miami.",
    preload: stripPreload("founders"),
    body: `${phead({ crumb: "Our story", h1: "Two friends, <em>one griddle</em>", lead: "Jealous Fork is run by Joaquin Ortiz and Henrik Telle. It began as a pancake food truck and grew into the restaurant on SW 42nd St." })}
${strip("founders", [], ["team", "truck", "anniversary"])}
<section class="sec oat"><div class="wrap split"><div class="rv">${media("truckguests", "(min-width:960px) 46vw, 100vw")}</div><div><p class="eyebrow">Chapter one</p><h2 style="margin-top:18px">First, <em>the truck</em></h2><p class="lead" style="margin-top:24px">A black truck with a script logo and a pancake menu. Guests lined up at the window, and the stacks got taller.</p></div></div></section>
<section class="sec"><div class="wrap split flip"><div class="rv">${media("roomwide", "(min-width:960px) 46vw, 100vw", { cls: "wide" })}</div><div><p class="eyebrow">Chapter two</p><h2 style="margin-top:18px">Then, <em>a room of our own</em></h2><p class="lead" style="margin-top:24px">The Kendall restaurant gave the pancakes a counter, a dining room and a full kitchen for breakfast, brunch and lunch.</p>${actions()}</div></div></section>
${visitBlock()}`,
  });
}

export function visit(): string {
  const faqs: Faq[] = [
    openFaq, whereFaq,
    { q: "Is there parking?", a: "The restaurant is in a shopping plaza with a parking lot in front." },
    { q: "How do I order at the restaurant?", a: "Order at the counter or from your table." },
  ];
  return render({
    path: "/visit", crumb: "Hours and location", faqs,
    title: "Hours and Location, SW 42nd St | Jealous Fork Miami",
    description: `${ADDRESS_LINE}. ${HOURS_SENTENCE}. Phone ${BIZ.phoneDisplay}.`,
    body: `<div class="wrap" style="padding-top:clamp(28px,5vw,64px)">${crumbs("Hours and location")}${status()}</div>${visitBlock("h1", "Hours and location").replace('class="sec white"', 'class="sec white" style="padding-top:40px;background:var(--paper)"')}${qaSection("Before you come", faqs, "/visit")}`,
  });
}

export function faq(menu: MenuSection[]): string {
  const faqs: Faq[] = [
    openFaq, whereFaq, orderFaq,
    { q: "Do you deliver?", a: "Yes. Online checkout offers pickup and delivery. The delivery fee is shown before you pay." },
    { q: "Do you take reservations?", a: "Reservations are handled through Resy and depend on availability." },
    { q: "How do I order at the restaurant?", a: "Order at the counter or from your table." },
    { q: "Do you have a gluten free pancake?", a: priceOf(menu, "gluten free pancake") ? `Yes, at ${priceOf(menu, "gluten free pancake")}. Tell us about any allergy before you order, because our kitchen also handles wheat.` : "Please call us about gluten free options." },
    { q: "Do you serve coffee?", a: priceOf(menu, "cafe con leche") ? `Yes. Cafe con leche is ${priceOf(menu, "cafe con leche")}, and there are espresso drinks, chai and matcha.` : "Yes, including cafe con leche and espresso drinks." },
    { q: "Are you open for dinner?", a: "No. Jealous Fork serves breakfast, brunch and lunch only." },
  ];
  return render({
    path: "/faq", crumb: "Questions", faqs,
    title: "Questions and Answers | Jealous Fork Kendall",
    description: "Hours, location, online ordering, delivery, reservations and gluten free options at Jealous Fork in Kendall, Miami.",
    body: `${phead({ crumb: "Questions", h1: "Questions, <em>answered</em>", lead: "Hours, ordering, delivery, reservations and allergies. Still unsure? Call us and we will help." , extra: `<div class="actions">${btn(`tel:${BIZ.phone}`, `Call ${BIZ.phoneDisplay}`)}${btn("/visit", "Hours and location", "oat")}</div>` })}
<section class="wrap narrow" style="padding-bottom:clamp(80px,9vw,140px)">${faqHtml(faqs)}${moreLinks("/faq")}</section>`,
  });
}

export function gallery(): string {
  const keys: PhotoKey[] = ["hero", "pour", "oreo", "salmon", "frenchtoast", "tiramisu", "banana", "strawberry", "bacon", "matcha", "room", "bar", "founders", "truck", "storefront", "flip"];
  return render({
    path: "/gallery", crumb: "Photos",
    title: "Photos: Pancakes, Brunch and the Room | Jealous Fork",
    description: "Photos of pancake stacks, brunch plates, the dining room and the food truck at Jealous Fork in Kendall, Miami.",
    preload: [{ key: "hero", sizes: "(min-width:900px) 31vw, 47vw" }],
    body: `${phead({ crumb: "Photos", h1: "Photos", lead: "Pancake stacks, brunch plates, the room on SW 42nd St and the truck where it started." })}
<section class="wrap" style="padding-bottom:clamp(80px,9vw,140px)"><div class="masonry">${keys.map((k, i) => `<figure>${media(k, "(min-width:900px) 31vw, 47vw", { eager: i === 0 })}</figure>`).join("")}</div>${actions()}</section>`,
  });
}

export function legal(kind: "privacy" | "terms"): string {
  const name = kind === "privacy" ? "Privacy Policy" : "Terms of Service";
  return render({
    path: `/${kind}`, noindex: true, title: `${name} | Jealous Fork`, description: `${name} for the Jealous Fork website and restaurant.`,
    body: `<section class="sec"><div class="wrap narrow prose">${LEGAL[kind]}</div></section>`,
  });
}

export function area(slug: string, menu: MenuSection[]): string | null {
  const a: Area | undefined = AREAS.find((x) => x.slug === slug);
  if (!a) return null;
  const pancakesList = pick(menu, ["lemon curd and blueberry pancake", "chocolate oreo chip pancake", "viking telle pancake", "to die for traditional pancake"]);
  const faqs: Faq[] = a.indexed ? [{ q: `How do I get to Jealous Fork from ${a.name}?`, a: a.route! }, openFaq] : [];
  const page: Page = {
    path: `/near/${a.slug}`, crumb: `Near ${a.name}`, noindex: !a.indexed, faqs,
    title: `Breakfast and Brunch Near ${a.name} | Jealous Fork`,
    description: `Pancakes, breakfast and brunch near ${a.name} at ${ADDRESS_LINE}. Directions, hours and menu.`,
    preload: stripPreload("pour"),
    body: `${phead({ crumb: `Near ${a.name}`, h1: `Breakfast and brunch <em>near ${esc(a.name)}</em>`, lead: `${a.route ?? `Jealous Fork is at ${ADDRESS_LINE}.`}`, extra: `<div class="actions">${btn(BIZ.maps, "Get directions", "", ' rel="noopener"')}${btn("/order", "Order online", "oat")}</div>` })}
${strip("pour", pancakesList)}
<section class="sec" style="padding-top:0"><div class="wrap">${table("Start with these", pancakesList)}${moreLinks("")}</div></section>${visitBlock()}`,
  };
  return render(page);
}

export function notFound(): string {
  return render({
    path: "/404", noindex: true, title: "Page Not Found | Jealous Fork", description: "That page does not exist.",
    body: `${phead({ h1: "That page is not <em>on the menu</em>", lead: "Try the menu, or come see us on SW 42nd St." })}`,
  });
}
