import { fetchStats } from "./_stats.js";

const BADGES = {
  repositories: { label: "REPOSITORIES", field: "repositories", accent: "#22d3ee" },
  privateRepositories: { label: "PRIVATE REPOS", field: "privateRepositories", accent: "#a78bfa" },
  projects: { label: "PROJECTS", field: "projects", accent: "#a78bfa" },
  stars: { label: "TOTAL STARS", field: "stars", accent: "#fbbf24" }
};

function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
  })[char]);
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0, s-maxage=0");
  res.setHeader("CDN-Cache-Control", "no-store");
  res.setHeader("Vercel-CDN-Cache-Control", "no-store");
  res.setHeader("Surrogate-Control", "no-store");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).send("Method not allowed");
  }
  const type = String(req.query.type || "");
  const badge = BADGES[type];
  if (!badge) return res.status(400).send("Unknown badge type");
  try {
    const stats = await fetchStats();
    const raw = stats[badge.field];
    const value = raw === null || raw === undefined ? "TOKEN NEEDED" : Number(raw).toLocaleString("en-US");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="56" viewBox="0 0 220 56" role="img" aria-label="${escapeXml(badge.label)}: ${escapeXml(value)}">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1730"/><stop offset="1" stop-color="#10102a"/></linearGradient>
        <linearGradient id="line" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${badge.accent}"/><stop offset="1" stop-color="#a78bfa"/></linearGradient>
        <filter id="glow"><feGaussianBlur stdDeviation="2.4" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect x="1" y="1" width="218" height="54" rx="12" fill="url(#bg)" stroke="#263b59"/>
      <rect x="12" y="12" width="3" height="32" rx="2" fill="url(#line)" filter="url(#glow)"/>
      <circle cx="27" cy="20" r="3" fill="${badge.accent}"><animate attributeName="opacity" values="1;.35;1" dur="1.8s" repeatCount="indefinite"/></circle>
      <text x="37" y="23" fill="#9fb4d0" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="10" font-weight="700" letter-spacing="1.3">${escapeXml(badge.label)} · LIVE</text>
      <text x="37" y="43" fill="#f8fafc" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="19" font-weight="800">${escapeXml(value)}</text>
      <text x="207" y="43" text-anchor="end" fill="#64748b" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="8">API ↗</text>
    </svg>`;
    return res.status(200).send(svg);
  } catch (error) {
    console.error("Live badge failed:", error);
    return res.status(502).send('<svg xmlns="http://www.w3.org/2000/svg" width="220" height="56"><rect width="220" height="56" rx="12" fill="#101827"/><text x="110" y="32" text-anchor="middle" fill="#fca5a5" font-family="Arial" font-size="12">LIVE API UNAVAILABLE</text></svg>');
  }
}
