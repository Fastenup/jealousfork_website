import type { Express, NextFunction, Request, Response } from "express";
import { createHash, createHmac, timingSafeEqual } from "crypto";

// Server-side admin auth. One secret, ADMIN_API_TOKEN: the /admin login form
// exchanges it for an httpOnly session cookie; scripts send it as a bearer token.
// Fails closed: if the variable is unset or too short, every admin route is 401.

const COOKIE_NAME = "jf_admin";
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const MIN_TOKEN_LENGTH = 16;

// Every non-GET /api route needs admin auth unless it is listed here.
const PUBLIC_WRITES: RegExp[] = [
  /^\/api\/orders$/,
  /^\/api\/inventory\/check$/,
  /^\/api\/contact$/,
  /^\/api\/webhooks\/square$/,
  /^\/api\/webhooks\/square\/subscriptions$/,
  /^\/api\/admin\/(login|logout)$/,
];

// GET routes that expose admin or diagnostic data.
const ADMIN_READS: RegExp[] = [
  /^\/api\/admin(\/|$)/,
  /^\/api\/debug(\/|$)/,
  /^\/api\/images(\/|$)/,
  /^\/api\/test-square-images$/,
  /^\/api\/test-brevo$/,
  /^\/api\/square-status$/,
];

function adminToken(): string | null {
  const token = process.env.ADMIN_API_TOKEN;
  return token && token.length >= MIN_TOKEN_LENGTH ? token : null;
}

function safeEqual(a: string, b: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

function sign(expires: string, token: string): string {
  return createHmac("sha256", token).update(`admin-session:${expires}`).digest("hex");
}

function readCookie(req: Request, name: string): string | undefined {
  for (const part of (req.headers.cookie || "").split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
}

function isAdmin(req: Request): boolean {
  const token = adminToken();
  if (!token) return false;

  const bearer = /^Bearer (.+)$/i.exec(req.headers.authorization || "")?.[1];
  if (bearer) return safeEqual(bearer, token);

  const [expires, signature] = (readCookie(req, COOKIE_NAME) || "").split(".");
  if (!expires || !signature || !(Number(expires) > Date.now())) return false;
  return safeEqual(signature, sign(expires, token));
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  // Express routing ignores case and a trailing slash, so match the same way.
  const path = req.path.toLowerCase().replace(/\/+$/, "");
  if (path !== "/api" && !path.startsWith("/api/")) return next();
  if (req.method === "OPTIONS") return next();

  const isRead = req.method === "GET" || req.method === "HEAD";
  const isProtected = isRead
    ? ADMIN_READS.some((route) => route.test(path))
    : !PUBLIC_WRITES.some((route) => route.test(path));

  if (!isProtected || isAdmin(req) || path === "/api/admin/session") return next();
  res.status(401).json({ error: "Admin authentication required" });
}

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: "strict" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/api",
});

// Must be called before any other route is registered.
export function setupAdminAuth(app: Express) {
  app.use(requireAdmin);

  app.post("/api/admin/login", (req, res) => {
    const token = adminToken();
    if (!token) {
      return res.status(503).json({ error: "Admin login is not configured on the server" });
    }
    const password = req.body?.password;
    if (typeof password !== "string" || !safeEqual(password, token)) {
      return res.status(401).json({ error: "Invalid password" });
    }
    const expires = String(Date.now() + SESSION_MS);
    res.cookie(COOKIE_NAME, `${expires}.${sign(expires, token)}`, {
      ...cookieOptions(),
      maxAge: SESSION_MS,
    });
    res.json({ authenticated: true });
  });

  app.post("/api/admin/logout", (_req, res) => {
    res.clearCookie(COOKIE_NAME, cookieOptions());
    res.json({ authenticated: false });
  });

  app.get("/api/admin/session", (req, res) => {
    res.set("Cache-Control", "no-store");
    res.json({ authenticated: isAdmin(req) });
  });
}
