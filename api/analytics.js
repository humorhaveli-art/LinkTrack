import { redis, json, requireAdmin, validSlug } from "./_lib.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") return json(res, 405, { error: "Method not allowed." });
  if (!requireAdmin(req, res)) return;
  const slug = String(req.query.slug || "");
  if (!validSlug(slug)) return json(res, 400, { error: "Invalid slug." });
  try {
    const db = redis();
    const [link, total, clicks] = await Promise.all([
      db.hgetall(`lt:link:${slug}`),
      db.get(`lt:count:${slug}`),
      db.lrange(`lt:clicks:${slug}`, 0, 499)
    ]);
    if (!link?.slug) return json(res, 404, { error: "Link not found." });
    const rows = (clicks || []).map(x => typeof x === "string" ? JSON.parse(x) : x);
    const group = (field) => {
      const out = {};
      rows.forEach(r => { const k = r[field] || "Unknown"; out[k] = (out[k] || 0) + 1; });
      return Object.entries(out).map(([name, value]) => ({ name, value })).sort((a,b) => b.value-a.value);
    };
    const today = new Date().toISOString().slice(0,10);
    const unique = await db.scard(`lt:visitors:${slug}:${today}`);
    const daily = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().slice(0,10);
      daily.push({ date: d.slice(5), clicks: Number(await db.get(`lt:daily:${slug}:${d}`) || 0) });
    }
    return json(res, 200, {
      link,
      totalClicks: Number(total || 0),
      uniqueVisitorsToday: Number(unique || 0),
      daily,
      byCountry: group("country"),
      byCity: group("city"),
      byDevice: group("device"),
      byBrowser: group("browser"),
      recentClicks: rows.slice(0, 50)
    });
  } catch (e) {
    return json(res, 500, { error: e.message || "Analytics error." });
  }
}