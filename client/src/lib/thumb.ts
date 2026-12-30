// Point Square menu photos at the resized copy (server/thumbs.ts). Other URLs are left alone.
const SQUARE = /^https:\/\/items-images-production\.s3\.us-west-2\.amazonaws\.com\/files\/([0-9a-f]{40})\/(original\.\w+)$/i;

export const thumb = (url: string, width: 240 | 480 | 720) => {
  const m = url.match(SQUARE);
  return m ? `/thumb/${width}/${m[1]}/${m[2]}` : url;
};

export const thumbSet = (url: string) =>
  SQUARE.test(url) ? [240, 480, 720].map(w => `${thumb(url, w as 240)} ${w}w`).join(', ') : undefined;
