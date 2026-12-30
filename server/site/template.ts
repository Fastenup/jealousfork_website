// Tiny copy templating so prices, hours and addresses are never typed into content.
// {token} or {token:argument}. [[optional text]] is dropped when a token inside it cannot resolve.
export type Resolver = (token: string, arg: string | undefined) => string | null;

const TOKEN = /\{([a-zA-Z]+)(?::([^{}]+))?\}/g;

function resolve(s: string, r: Resolver): string | null {
  let ok = true;
  const out = s.replace(TOKEN, (_, token, arg) => {
    const v = r(token, arg);
    if (v === null || v === "") ok = false;
    return v ?? "";
  });
  return ok ? out : null;
}

export function fill(value: string | string[], r: Resolver): string {
  for (const candidate of Array.isArray(value) ? value : [value]) {
    const out = resolve(candidate.replace(/\[\[([\s\S]*?)\]\]/g, (_, part) => resolve(part, r) ?? ""), r);
    if (out !== null) return out;
  }
  return "";
}
