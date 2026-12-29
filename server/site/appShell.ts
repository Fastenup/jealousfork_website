import { analytics, fontPreload } from "./layout";
import { SITE } from "./config";

// Head tags for the client-side ordering app. These pages are not indexed.
const TITLES: Array<[RegExp, string]> = [
  [/^\/order\/?$/, `Order Online | ${SITE.name}`],
  [/^\/checkout\/?$/, `Checkout | ${SITE.name}`],
  [/^\/order-confirmation\/[^/]+$/, `Order Confirmation | ${SITE.name}`],
  [/^\/admin\/?$/, `Admin | ${SITE.name}`],
];

// The React ordering app is only served to sites that use the built in Square ordering.
export const isAppRoute = (pathname: string) => SITE.order.builtin && TITLES.some(([p]) => p.test(pathname));

// Start the display font, and on the menu page the menu request, before the app script runs.
const preloads = (pathname: string) =>
  fontPreload() +
  (/^\/order\/?$/.test(pathname) ? `<link rel="preload" href="/api/menu" as="fetch" crossorigin="use-credentials">` : "");

export function appShell(html: string, pathname: string): string {
  const title = TITLES.find(([p]) => p.test(pathname))?.[1] ?? SITE.name;
  return html
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${title}</title>`)
    .replace("</head>", () => `${preloads(pathname)}${analytics()}</head>`);
}
