// QA gate for any Kian Sites restaurant. Run against a local, preview or live URL.
//   node scripts/site-gate.mjs https://preview.example.com
const base = process.argv[2]?.replace(/\/$/, "");
if (!base) throw new Error("usage: node scripts/site-gate.mjs <base url>");
const get = async (p) => {
  const r = await fetch(base + p, { headers: { "user-agent": "Mozilla/5.0 (compatible; OAI-SearchBot/1.0)" } });
  return { status: r.status, body: await r.text(), robots: r.headers.get("x-robots-tag") || "" };
};
const fail = [];
const sitemap = await get("/sitemap.xml");
const paths = [...sitemap.body.matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map((m) => m[1] || "/").filter((p) => !/\.(webp|jpg)$/.test(p));
if (!paths.length) fail.push("sitemap has no pages");
const seen = { title: new Map(), h1: new Map() };
const types = new Set();
for (const p of paths) {
  const { status, body } = await get(p);
  if (status !== 200) { fail.push(`${p}: status ${status}`); continue; }
  const found = { title: body.match(/<title>([^<]*)<\/title>/)?.[1], h1: body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]+>/g, "") };
  for (const k of ["title", "h1"]) {
    if (!found[k]) fail.push(`${p}: no ${k}`);
    else if (seen[k].has(found[k])) fail.push(`${p}: same ${k} as ${seen[k].get(found[k])}`);
    else seen[k].set(found[k], p);
  }
  if ((body.match(/<h1/g) || []).length !== 1) fail.push(`${p}: needs exactly one h1`);
  if (!/<link rel="canonical"/.test(body)) fail.push(`${p}: no canonical`);
  if (!/"@type":"Restaurant"/.test(body)) fail.push(`${p}: no Restaurant JSON-LD`);
  if (/data-kian-(points|rewards)/.test(body)) console.log(`note: ${p} has a loyalty slot (loyalty.enabled)`);
  for (const m of body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { for (const n of JSON.parse(m[1])["@graph"]) types.add(n["@type"] + (n.potentialAction ? ` (${[n.potentialAction].flat().map((a) => a["@type"]).join("+")})` : "")); }
    catch { fail.push(`${p}: JSON-LD does not parse`); }
  }
  const text = body.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ");
  if (/[*\u2014]/.test(text)) fail.push(`${p}: asterisk or em dash in copy`);
  if (/\{[a-zA-Z]+(:[^{}]*)?\}|\[\[|TODO/.test(text)) fail.push(`${p}: unfilled token or TODO`);
  const claim = text.match(/aggregateRating|\b\d(\.\d)? stars?\b|#1\b|voted best|only \d+ left/i);
  if (claim) fail.push(`${p}: unproven claim "${claim[0]}"`);
}
const prices = ((await get("/full-menu")).body.match(/class="price">\$[\d.]+/g) || []).length;
if (!prices) fail.push("/full-menu: a crawler sees no prices");
for (const p of ["/robots.txt", "/llms.txt"]) if ((await get(p)).status !== 200) fail.push(`${p} missing`);
console.log(`pages ${paths.length}, unique titles ${seen.title.size}, unique h1 ${seen.h1.size}, crawler prices ${prices}, X-Robots-Tag "${sitemap.robots}"`);
console.log(`JSON-LD types: ${[...types].join(", ")}`);
console.log(fail.length ? `FAIL\n${fail.join("\n")}` : "PASS");
process.exit(fail.length ? 1 : 0);
