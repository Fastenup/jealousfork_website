// Resized copies of Square menu photos for the ordering pages (Square originals run to several MB).
// Only Square's own item-image bucket can be requested; anything that fails falls back to the original.
import type { Express } from "express";
import sharp from "sharp";

const BUCKET = "https://items-images-production.s3.us-west-2.amazonaws.com/files";
const cache = new Map<string, Promise<Buffer>>();
const MAX_ENTRIES = 600;
sharp.concurrency(1);
sharp.cache(false);

async function render(source: string, width: number): Promise<Buffer> {
  const res = await fetch(source, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`image ${res.status}`);
  return sharp(Buffer.from(await res.arrayBuffer()))
    .rotate()
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 66 })
    .toBuffer();
}

export function registerThumbs(app: Express) {
  app.get("/thumb/:width/:id/:file", async (req, res) => {
    const { width, id, file } = req.params;
    if (!/^(240|480|720)$/.test(width) || !/^[0-9a-f]{40}$/.test(id) || !/^original\.(jpe?g|png|webp|gif)$/i.test(file)) {
      return res.status(404).end();
    }
    const source = `${BUCKET}/${id}/${file}`;
    const key = `${width}/${id}`;
    let job = cache.get(key);
    if (!job) {
      job = render(source, Number(width));
      cache.set(key, job);
      if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value!);
    }
    try {
      const body = await job;
      res.set("Cache-Control", "public, max-age=31536000, immutable").type("image/webp").send(body);
    } catch {
      cache.delete(key);
      res.redirect(302, source);
    }
  });
}
