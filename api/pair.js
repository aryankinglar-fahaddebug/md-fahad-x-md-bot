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
  if (!worker || !token) return res.status(503).json({ error: "Pairing worker is not configured. Set WORKER_URL and WORKER_API_TOKEN." });
  const number = String(req.body?.number || "").replace(/\D/g, "");
  if (number.length < 10 || number.length > 15) return res.status(400).json({ error: "Enter a valid country code and WhatsApp number." });
  try {
    const upstream = await fetch(`${worker}/internal/pair`, {
      method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({ number }), signal: AbortSignal.timeout(20000)
    });
    const data = await upstream.json().catch(() => ({}));
    return res.status(upstream.status).json(data);
  } catch (err) {
    return res.status(502).json({ error: `Could not reach pairing worker: ${err.message}` });
  }
};
