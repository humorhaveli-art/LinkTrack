import { Redis } from "@upstash/redis";
import crypto from "node:crypto";

let redisClient;
export function redis() {
  // Vercel's Upstash integration currently provisions KV_REST_API_* variables.
  // Also accept the standard UPSTASH_REDIS_REST_* names for manual setups.
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) {
    throw new Error("Redis is not configured. Connect Upstash to Vercel (KV_REST_API_URL / KV_REST_API_TOKEN) or set UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN.");
  }
  if (!redisClient) redisClient = new Redis({ url, token });
  return redisClient;
}

export function json(res, status, body) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8").send(JSON.stringify(body));
}

export function requireAdmin(req, res) {
  const expected = process.env.ADMIN_API_KEY;
  const supplied = req.headers["x-admin-key"];
  if (!expected) {
    json(res, 503, { error: "Admin API key is not configured. Add ADMIN_API_KEY in Vercel Environment Variables." });
    return false;
  }
  if (typeof supplied !== "string" || supplied.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(supplied), Buffer.from(expected))) {
    json(res, 401, { error: "Unauthorized. Enter your dashboard API key." });
    return false;
  }
  return true;
}

export function validSlug(value) {
  return typeof value === "string" && /^[a-zA-Z0-9_-]{3,40}$/.test(value) &&
    !["api", "s", "assets", "favicon", "robots", "dashboard"].includes(value.toLowerCase());
}

export function normalizeUrl(value) {
  try {
    const u = new URL(value);
    if (!["http:", "https:"].includes(u.protocol)) return null;
    return u.toString();
  } catch { return null; }
}

export function getGeo(req) {
  // Approximate IP-derived location headers; never GPS and may be absent.
  const city = decodeHeader(req.headers["x-vercel-ip-city"]);
  const region = decodeHeader(req.headers["x-vercel-ip-country-region"]);
  const country = req.headers["x-vercel-ip-country"] || null;
  return { city, region, country };
}
function decodeHeader(value) {
  if (typeof value !== "string") return null;
  try { return decodeURIComponent(value).slice(0, 100); } catch { return value.slice(0, 100); }
}

export function getClientId(req, res) {
  const cookies = Object.fromEntries((req.headers.cookie || "").split(";").map(v => {
    const i = v.indexOf("=");
    return i < 0 ? ["", ""] : [v.slice(0, i).trim(), decodeURIComponent(v.slice(i + 1).trim())];
  }).filter(([k]) => k));
  let id = cookies.lt_vid;
  if (!id || !/^[a-f0-9-]{36}$/i.test(id)) {
    id = crypto.randomUUID();
    const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
    res.setHeader("Set-Cookie", `lt_vid=${id}; Path=/; Max-Age=2592000; SameSite=Lax; HttpOnly${secure}`);
  }
  return crypto.createHash("sha256").update(id).digest("hex");
}

export function parseAgent(ua = "") {
  const browser = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" :
    /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Other";
  const os = /Android/.test(ua) ? "Android" : /iPhone|iPad|iPod/.test(ua) ? "iOS" :
    /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "macOS" :
    /Linux/.test(ua) ? "Linux" : "Other";
  const device = /iPad|Tablet/.test(ua) ? "Tablet" :
    /Mobile|Android|iPhone/.test(ua) ? "Mobile" : "Desktop";
  return { browser, os, device };
}

export function safeReferrer(value) {
  if (!value) return "Direct";
  try { return new URL(value).hostname.slice(0, 120); } catch { return "Other"; }
}