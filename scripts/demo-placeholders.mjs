// Draws the colour block placeholders for the fictional demo restaurant. No photographs.
//   node scripts/demo-placeholders.mjs <outFolder>
import fs from "fs";
import path from "path";

const out = process.argv[2];
const palette = ["#0e2f2b", "#1f6f63", "#e0a43a", "#c4553d", "#5b8c6e", "#d9c7a3"];
const art = (i, w, h, label) => {
  const [a, b, c] = [palette[i % 6], palette[(i + 2) % 6], palette[(i + 4) % 6]];
  const r = Math.min(w, h);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${a}"/><circle cx="${w * 0.62}" cy="${h * 0.44}" r="${r * 0.36}" fill="${b}"/><circle cx="${w * 0.62}" cy="${h * 0.44}" r="${r * 0.25}" fill="${c}"/><path d="M0 ${h * 0.78}Q${w * 0.3} ${h * 0.66} ${w * 0.55} ${h * 0.8}T${w} ${h * 0.76}V${h}H0Z" fill="#000" opacity=".22"/><text x="${w * 0.05}" y="${h * 0.95}" font-family="sans-serif" font-size="${r * 0.035}" fill="#fff" opacity=".85">${label.startsWith("hero") ? "" : `Placeholder: ${label}`}</text></svg>`;
};
const set = { herotall: [1080, 1800], herowide: [1920, 1200], band: [1920, 1080], pho: [1080, 1080], brisket: [1080, 1080], greenpho: [1080, 1080], banhmi: [1080, 1350], bao: [1080, 1080], bowl: [1080, 1080], rolls: [1080, 1080], coffee: [1080, 1350], room: [1080, 720], counter: [1080, 1350], herbs: [1080, 1080], broth: [1080, 1350] };
fs.mkdirSync(out, { recursive: true });
Object.entries(set).forEach(([k, [w, h]], i) => fs.writeFileSync(path.join(out, `${k}.svg`), art(i, w, h, k)));
