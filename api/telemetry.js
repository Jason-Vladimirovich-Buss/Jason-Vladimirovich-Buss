import { fetchTelemetry } from "./_telemetry.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  try {
    return res.status(200).json(await fetchTelemetry());
  } catch (error) {
    console.error("GitHub telemetry failed:", error);
    return res.status(502).json({ error: "GitHub telemetry is temporarily unavailable.", detail: error.message });
  }
}
