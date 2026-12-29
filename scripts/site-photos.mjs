// Turns a folder of originals (jpg, png, webp, svg) into the responsive webp set a site needs,
// and prints the "photos" block for site.json. The file name is the photo key.
//   node scripts/site-photos.mjs <slug> <folder>
import fs from "fs";
import path from "path";
import sharp from "sharp";

const [slug, src] = process.argv.slice(2);
if (!slug || !src) throw new Error("usage: node scripts/site-photos.mjs <slug> <folder>");
const out = path.join("public", "img", slug);
fs.mkdirSync(out, { recursive: true });
const photos = {};
for (const file of fs.readdirSync(src).filter((f) => /\.(jpe?g|png|webp|svg)$/i.test(f)).sort()) {
  const key = path.parse(file).name.toLowerCase().replace(/[^a-z0-9]/g, "");
  const input = await sharp(path.join(src, file)).rotate().toBuffer();
  const meta = await sharp(input).metadata();
  const sizes = meta.width >= 1600 ? [480, 720, 1080, 1440, 1920] : [240, 480, 720, 1080];
  const widths = sizes.filter((w) => w <= meta.width);
  if (!widths.length) widths.push(meta.width);
  for (const w of widths) await sharp(input).resize(w).webp({ quality: 72 }).toFile(path.join(out, `${key}-${w}.webp`));
  const w = widths[widths.length - 1];
  photos[key] = { alt: "TODO describe this photo", widths, w, h: Math.round((w * meta.height) / meta.width) };
}
console.log(JSON.stringify(photos, null, 2));
