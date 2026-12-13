import { json, redis } from "./_lib.js";
export default async function handler(req, res) {
  if (req.method !== "GET") return json(res, 405, { error: "Method not allowed." });
  try { await redis().ping(); return json(res, 200, { ok: true, service: "LinkTrack API", storage: "connected" }); }
  catch (e) { return json(res, 503, { ok: false, error: e.message || "Storage unavailable" }); }
}