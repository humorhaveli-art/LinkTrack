import { redis, getGeo, getClientId, parseAgent, safeReferrer } from "./_lib.js";

function readSlug(req) {
  const fromQuery = req.query?.slug;
  if (typeof fromQuery === "string" && fromQuery) return fromQuery;
  // Vercel rewrites can differ in how query parameters are exposed across deployments.
  const requestPath = String(req.url || req.originalUrl || "").split("?")[0];
  const match = requestPath.match(/^\/s\/([a-zA-Z0-9_-]{3,40})\/?$/);
  return match ? match[1] : "";
}

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return res.status(405).send("Method not allowed");
  }
  const slug = readSlug(req);
  if (!/^[a-zA-Z0-9_-]{3,40}$/.test(slug)) return res.status(404).send("Link not found");
  try {
    const db = redis();
    const link = await db.hgetall(`lt:link:${slug}`);
    // Treat only an explicit inactive flag as disabled; older records may omit it.
    if (!link || !link.destinationUrl || link.active === "0" || link.active === false) {
      return res.status(404).send("Link not found");
    }
    const now = Date.now();
    const geo = getGeo(req);
    const agent = parseAgent(req.headers["user-agent"] || "");
    const visitor = getClientId(req, res);
    const click = {
      at: now,
      country: geo.country || "Unknown",
      region: geo.region || "Unknown",
      city: geo.city || "Unknown",
      device: agent.device,
      browser: agent.browser,
      os: agent.os,
      referrer: safeReferrer(req.headers.referer)
    };
    await Promise.all([
      db.incr(`lt:count:${slug}`),
      db.incr(`lt:daily:${slug}:${new Date(now).toISOString().slice(0,10)}`),
      db.lpush(`lt:clicks:${slug}`, JSON.stringify(click)),
      db.ltrim(`lt:clicks:${slug}`, 0, 4999),
      db.sadd(`lt:visitors:${slug}:${new Date(now).toISOString().slice(0,10)}`, visitor),
      db.expire(`lt:visitors:${slug}:${new Date(now).toISOString().slice(0,10)}`, 60 * 60 * 24 * 40)
    ]);
    res.setHeader("Location", link.destinationUrl);
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    return res.status(302).end();
  } catch (e) {
    // If analytics fails, still try to deliver the original destination.
    try {
      const link = await redis().hgetall(`lt:link:${slug}`);
      if (link?.destinationUrl && link.active !== "0" && link.active !== false) {
        res.setHeader("Location", link.destinationUrl);
        res.setHeader("Cache-Control", "no-store");
        return res.status(302).end();
      }
    } catch {}
    return res.status(503).send("Link temporarily unavailable.");
  }
}