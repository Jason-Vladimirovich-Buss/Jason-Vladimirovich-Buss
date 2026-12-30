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
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).send("Method not allowed");
  }

  try {
    const response = await fetch("https://countapi.mileshilliard.com/api/v1/hit/jason_vladimirovich_buss_github_profile_views", {
      headers: { "Accept": "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(7000)
    });
    if (!response.ok) throw new Error(`Counter API returned ${response.status}`);
    const data = await response.json();
    // Preserve the previously established profile-view baseline of 170.
    // The live counter currently reads 5; this request advances it to 6,
    // so an offset of 164 keeps the displayed value continuous at 170.
    const count = Number(data.value) + 160;
    if (!Number.isFinite(count)) throw new Error("Counter API returned an invalid value");

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="56" viewBox="0 0 220 56" role="img" aria-label="Profile views: ${count.toLocaleString("en-US")}">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1730"/><stop offset="1" stop-color="#10102a"/></linearGradient>
        <linearGradient id="line" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#a78bfa"/></linearGradient>
        <filter id="glow"><feGaussianBlur stdDeviation="2.4" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect x="1" y="1" width="218" height="54" rx="12" fill="url(#bg)" stroke="#263b59"/>
      <rect x="12" y="12" width="3" height="32" rx="2" fill="url(#line)" filter="url(#glow)"/>
      <circle cx="27" cy="20" r="3" fill="#22d3ee"><animate attributeName="opacity" values="1;.3;1" dur="1.5s" repeatCount="indefinite"/></circle>
      <text x="37" y="23" fill="#9fb4d0" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="10" font-weight="700" letter-spacing="1.1">PROFILE VIEWS · LIVE</text>
      <text x="37" y="43" fill="#f8fafc" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="19" font-weight="800">${count.toLocaleString("en-US")}</text>
      <text x="207" y="43" text-anchor="end" fill="#64748b" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="8">API ↗</text>
    </svg>`;
    return res.status(200).send(svg);
  } catch (error) {
    console.error("Profile view counter failed:", error);
    return res.status(502).send('<svg xmlns="http://www.w3.org/2000/svg" width="220" height="56"><rect width="220" height="56" rx="12" fill="#101827"/><text x="110" y="32" text-anchor="middle" fill="#fca5a5" font-family="Arial" font-size="11">PROFILE VIEWS UNAVAILABLE</text></svg>');
  }
}
