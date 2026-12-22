const crypto = require("crypto");
function matches(a, b) {
  const x = Buffer.from(String(a || "")); const y = Buffer.from(String(b || ""));
  return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
}
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "POST required." });
  if (!process.env.PAIRING_PAGE_PASSWORD || !matches(req.body?.passphrase, process.env.PAIRING_PAGE_PASSWORD)) return res.status(401).json({ error: "Pairing passphrase is incorrect." });
  const worker = String(process.env.WORKER_URL || "").replace(/\/$/, "");
  const token = process.env.WORKER_API_TOKEN || "";
  if (!worker || !token) return res.status(503).json({ error: "Pairing worker is not configured." });
  try {
    const upstream = await fetch(`${worker}/internal/status`, {
      headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10000)
    });
    return res.status(upstream.status).json(await upstream.json().catch(() => ({ error: "Invalid worker response" })));
  } catch (err) {
    return res.status(502).json({ error: `Could not reach pairing worker: ${err.message}` });
  }
};
