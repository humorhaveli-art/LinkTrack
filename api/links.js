import { redis, json, requireAdmin, validSlug, normalizeUrl } from "./_lib.js";

const LINK_PREFIX = "lt:link:";
const LINKS_SET = "lt:links";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (!requireAdmin(req, res)) return;
  try {
    const db = redis();
    if (req.method === "GET") {
      const slugs = await db.smembers(LINKS_SET);
      const links = await Promise.all((slugs || []).map(s => db.hgetall(`${LINK_PREFIX}${s}`)));
      return json(res, 200, { links: links.filter(x => x && x.slug).sort((a,b) => Number(b.createdAt)-Number(a.createdAt)) });
    }
    if (req.method === "POST") {
      const { destinationUrl, slug, title } = req.body || {};
      const destination = normalizeUrl(destinationUrl);
      if (!destination) return json(res, 400, { error: "Enter a valid http or https destination URL." });
      const code = slug || Math.random().toString(36).slice(2, 9);
      if (!validSlug(code)) return json(res, 400, { error: "Alias must be 3–40 letters, numbers, underscores or hyphens." });
      const key = `${LINK_PREFIX}${code}`;
      if (await db.exists(key)) return json(res, 409, { error: "That alias is already taken." });
      const record = { slug: code, destinationUrl: destination, title: String(title || "").slice(0, 100), createdAt: String(Date.now()), active: "1" };
      await db.hset(key, record);
      await db.sadd(LINKS_SET, code);
      const host = req.headers["x-forwarded-host"] || req.headers.host;
      const base = (process.env.PUBLIC_BASE_URL || (host ? `https://${host}` : "")).replace(/\/$/, "");
      return json(res, 201, { link: { ...record, shortUrl: `${base}/s/${code}` } });
    }
    if (req.method === "DELETE") {
      const slug = req.query.slug;
      if (!validSlug(slug)) return json(res, 400, { error: "Invalid slug." });
      await db.del(`${LINK_PREFIX}${slug}`, `lt:clicks:${slug}`, `lt:visitors:${slug}`);
      await db.srem(LINKS_SET, slug);
      return json(res, 200, { ok: true });
    }
    res.setHeader("Allow", "GET, POST, DELETE, OPTIONS");
    return json(res, 405, { error: "Method not allowed." });
  } catch (e) {
    return json(res, 500, { error: e.message || "Server error." });
  }
}