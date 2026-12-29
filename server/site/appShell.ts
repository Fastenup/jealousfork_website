import { analytics } from "./layout";

// Head tags for the client-side ordering app. These pages are not indexed.
const TITLES: Array<[RegExp, string]> = [
  [/^\/order\/?$/, "Order Online | Jealous Fork"],
  [/^\/checkout\/?$/, "Checkout | Jealous Fork"],
  [/^\/order-confirmation\/[^/]+$/, "Order Confirmation | Jealous Fork"],
  [/^\/admin\/?$/, "Admin | Jealous Fork"],
];

export const isAppRoute = (pathname: string) => TITLES.some(([p]) => p.test(pathname));

export function appShell(html: string, pathname: string): string {
  const title = TITLES.find(([p]) => p.test(pathname))?.[1] ?? "Jealous Fork";
  return html
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${title}</title>`)
    .replace("</head>", () => `${analytics()}</head>`);
}
