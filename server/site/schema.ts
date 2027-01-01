// Kian Sites config schema. One sites/<slug>/site.json per restaurant. Field guide: KIAN-SITES.md.
import { z } from "zod";

const hex = z.string().regex(/^#[0-9a-f]{6}$/i, "use a 6 digit hex colour");
/** A string, or a list of candidates: the first whose {tokens} all resolve is used. */
const text = z.union([z.string(), z.array(z.string()).nonempty()]);
const link = z.tuple([z.string(), z.string()]);
const faq = z.object({ q: z.string(), a: text });
const day = z.object({ dayOfWeek: z.string(), opens: z.string().nullable(), closes: z.string().nullable(), isClosed: z.boolean() });
const dishSet: z.ZodType<DishSet> = z.lazy(() => z.union([z.object({ section: z.string() }).strict(), z.object({ names: z.array(z.string()) }).strict(), z.array(dishSet)]));
export type DishSet = { section: string } | { names: string[] } | DishSet[];
const address = z.object({ street: z.string(), city: z.string().min(1), region: z.string(), zip: z.string(), note: z.string().optional() });
/** One store. The first location is the primary one (header, footer, area and category pages). */
const location = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  /** Neighbourhood or district used in the page title and H1. */
  area: z.string().min(1),
  address,
  geo: z.object({ lat: z.number(), lng: z.number() }),
  phone: z.string(),
  phoneDisplay: z.string(),
  hours: z.array(day).length(7),
  maps: z.string().url(),
  /** Order page for this store, when it differs from order.url. */
  orderUrl: z.string().optional(),
  photo: z.string(),
});
export type Location = z.infer<typeof location>;
const chapter = z.object({ eyebrow: z.string(), h2: z.string(), text: z.string(), photo: z.string(), tone: z.string().optional(), flip: z.boolean().optional(), wide: z.boolean().optional(), actions: z.boolean().optional() });

export const siteSchema = z.object({
  slug: z.string(),
  /** Fictional or sales demo: noindex everywhere, no analytics, visible label. */
  demo: z.object({ label: z.string() }).optional(),
  updated: z.string(),
  name: z.string(),
  origin: z.string().url(),
  legalName: z.string().optional(),
  timezone: z.string(),
  locations: z.array(location).nonempty(),
  /** What the sticky button does. "kian" follows the Kian flow (waitlist or reserve) and falls back to order. */
  cta: z.object({ sticky: z.enum(["order", "kian"]) }).default({ sticky: "order" }),
  /** Rewards section and points lines. Off until Kian supplies data. Needs kian.slug. */
  loyalty: z.object({ enabled: z.boolean() }).default({ enabled: false }),
  social: z.array(link).default([]),
  sameAs: z.array(z.string()).default([]),
  reservations: z.object({ url: z.string().url(), ctaLabel: z.string(), linkLabel: z.string() }).optional(),
  order: z.object({
    /** True only for the built in Square ordering app (/order, /checkout, /admin). */
    builtin: z.boolean(),
    url: z.string().nullable(),
    label: z.string().default("Order online"),
  }),
  seo: z.object({
    description: z.string(),
    servesCuisine: z.array(z.string()),
    priceRange: z.string(),
    images: z.array(z.string()),
    ogImage: z.string(),
    llmsSummary: z.string(),
    llmsPages: z.array(link),
    sitemapImages: z.record(z.array(z.string())).default({}),
    ga4: z.string().optional(),
    bingVerification: z.string().optional(),
    redirects: z.record(z.string()).default({}),
  }),
  theme: z.object({
    colors: z.object({ ink: hex, paper: hex, oat: hex, oat2: hex, cream: hex, white: hex, mute: hex, dmute: hex, shade: hex }),
    radius: z.string(),
    radiusSmall: z.string(),
    fonts: z.object({
      display: z.object({ family: z.string(), src: z.string(), weight: z.string(), preload: z.boolean().default(true) }),
      fallback: z.object({ family: z.string(), local: z.array(z.string()), sizeAdjust: z.string(), ascent: z.string(), descent: z.string() }),
      body: z.object({ family: z.string(), faces: z.array(z.object({ weight: z.string(), src: z.string() })) }),
    }),
  }),
  logo: z.object({ dark: z.string(), light: z.string(), w: z.number(), h: z.number(), height: z.number(), footerHeight: z.number() }),
  photoBase: z.string(),
  photos: z.record(z.object({ alt: z.string(), widths: z.array(z.number()).nonempty(), w: z.number(), h: z.number() })),
  menu: z.object({
    source: z.enum(["square", "file"]),
    /** JSON file in the site folder when source is "file". */
    file: z.string().optional(),
    /** Square category (lowercase, no commas) to display name, in display order. */
    sections: z.record(z.string()),
    hidden: z.array(z.string()).default([]),
    photoByDish: z.record(z.string()).default({}),
    fixes: z.array(link).default([]),
  }),
  sets: z.record(dishSet).default({}),
  awards: z.array(z.object({ by: z.string(), year: z.string(), line: z.string(), image: z.string(), w: z.number(), h: z.number(), proof: z.string() })).default([]),
  /** Real, owner provided quotes only. Never generated or edited. */
  reviews: z.array(z.object({ quote: z.string(), name: z.string(), source: z.string() })).default([]),
  kian: z.object({ slug: z.string(), flow: z.enum(["waitlist", "reserve"]), secondaryLabel: z.string().optional() }).optional(),
  sections: z.object({
    hero: z.boolean(), statement: z.boolean(), marquee: z.boolean(), featured: z.boolean(), index: z.boolean(), story: z.boolean(),
    award: z.boolean(), reviews: z.boolean(), visit: z.boolean(), faq: z.boolean(), about: z.boolean(), gallery: z.boolean(),
    areas: z.boolean(), order: z.boolean(), kian: z.boolean(), poweredBy: z.boolean(),
  }),
  nav: z.object({ main: z.array(link), sheet: z.array(link), more: z.array(link), eat: z.array(link), visit: z.array(link) }),
  footer: z.object({ cta: z.string() }),
  home: z.object({
    title: z.string(), description: z.string(), h1: z.string(), lead: z.string(), heroTall: z.string(), heroWide: z.string(),
    statement: z.string(),
    marquee: z.object({ set: z.string(), strip: z.string() }).optional(),
    featured: z.object({ eyebrow: z.string(), h2: z.string(), lead: z.string(), button: link.optional(), dishes: z.array(z.string()), squarePhotos: z.array(z.string()).default([]) }),
    index: z.object({ eyebrow: z.string(), h2: z.string(), rows: z.array(z.object({ href: z.string(), title: z.string(), photo: z.string(), dish: z.string().optional(), text })) }),
    story: z.object({ photo: z.string(), eyebrow: z.string(), h2: z.string(), text: z.string(), button: link }),
  }),
  visit: z.object({ title: z.string(), description: z.string(), heading: z.string(), lead: z.string(), photo: z.string(), faqTitle: z.string(), faqs: z.array(faq) }),
  fullMenu: z.object({ title: z.string(), description: z.string(), h1: z.string(), lead: z.string(), schemaName: z.string() }),
  /** Food category pages, one URL each, with the city or area in title and H1. */
  categories: z.array(z.object({
    path: z.string().regex(/^\/[a-z0-9-]+$/), crumb: z.string(), title: z.string(), description: z.string(), h1: z.string(), lead: z.string(),
    photo: z.string(), stripExtra: z.array(z.string()).optional(), featured: z.array(z.string()),
    tables: z.array(link), story: z.object({ h2: z.string(), text: z.string(), photo: z.string() }), faqTitle: z.string(), faqs: z.array(faq),
  })),
  about: z.object({ crumb: z.string(), title: z.string(), description: z.string(), h1: z.string(), lead: z.string(), photo: z.string(), stripExtra: z.array(z.string()), chapters: z.array(chapter) }),
  faq: z.object({ title: z.string(), description: z.string(), h1: z.string(), lead: z.string(), faqs: z.array(faq) }),
  gallery: z.object({ crumb: z.string(), title: z.string(), description: z.string(), lead: z.string(), photos: z.array(z.string()) }),
  areas: z.object({
    names: z.array(z.string()),
    /** Only areas with real, specific directions are indexed. */
    routes: z.record(z.string()),
    title: z.string(), description: z.string(), h1: z.string(), faqQuestion: z.string(), fallbackLead: z.string(),
    photo: z.string(), tableCaption: z.string(), dishes: z.array(z.string()),
  }),
  notFound: z.object({ h1: z.string(), lead: z.string() }),
});

export type Site = z.infer<typeof siteSchema>;
