import { fetchTelemetry } from "./_telemetry.js";

function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
  })[char]);
}
function number(value) {
  return Number(value || 0).toLocaleString("en-US");
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0, s-maxage=0");
  res.setHeader("CDN-Cache-Control", "no-store");
  res.setHeader("Vercel-CDN-Cache-Control", "no-store");
  res.setHeader("Surrogate-Control", "no-store");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  if (req.method !== "GET") return res.status(405).send("Method not allowed");
  try {
    const data = await fetchTelemetry();
    const metrics = [
      ["CONTRIBUTIONS", data.totalContributions, "#22d3ee"],
      ["OWNED REPO COMMITS", data.commits, "#a78bfa"],
      ["PRIVATE REPOS", data.privateRepositories, "#f472b6"],
      ["PULL REQUESTS", data.pullRequests, "#34d399"],
      ["ISSUES", data.issues, "#fbbf24"]
    ];
    const tiles = metrics.map((item, index) => {
      const x = 24 + index * 184;
      return `<g><rect x="${x}" y="66" width="168" rx="13" fill="#0b1730" stroke="#263b59"/>
        <circle cx="${x + 19}" cy="88" r="4" fill="${item[2]}"><animate attributeName="opacity" values="1;.35;1" dur="2s" repeatCount="indefinite"/></circle>
        <text x="${x + 33}" y="92" fill="#9fb4d0" font-size="10" font-weight="700" letter-spacing="1">${item[0]}</text>
        <text x="${x + 18}" y="128" fill="#f8fafc" font-size="24" font-weight="800">${number(item[1])}</text></g>`;
    }).join("");
    const days = data.recent30Days;
    const max = Math.max(1, ...days.map(day => day.count));
    const bars = days.map((day, index) => {
      const height = Math.max(2, Math.round((day.count / max) * 34));
      return `<rect x="${26 + index * 11}" y="${218 - height}" width="7" height="${height}" rx="2" fill="#22d3ee" opacity="${day.count ? .9 : .2}"><title>${escapeXml(day.date)}: ${day.count} contributions</title></rect>`;
    }).join("");
    const languageNames = data.languages.map(language => language.name);
    const languageLines = [];
    let currentLine = "";
    for (const name of languageNames) {
      const candidate = currentLine ? currentLine + "  ·  " + name : name;
      if (candidate.length > 78 && currentLine) {
        languageLines.push(currentLine);
        currentLine = name;
      } else {
        currentLine = candidate;
      }
    }
    if (currentLine) languageLines.push(currentLine);
    if (!languageLines.length) languageLines.push("No language data");
    const languageText = languageLines.map((line, index) =>
      `<text x="390" y="${210 + index * 21}" fill="#e2e8f0" font-family="Inter,Segoe UI,Arial" font-size="12">${escapeXml(line)}</text>`
    ).join("");
    const svgHeight = Math.max(278, 232 + languageLines.length * 21 + 30);
    const updated = new Date(data.updatedAt).toISOString().replace("T", " ").slice(0, 19) + " UTC";
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="${svgHeight}" viewBox="0 0 960 ${svgHeight}" role="img" aria-label="Live GitHub telemetry for ${escapeXml(data.username)}">
      <defs><linearGradient id="border" x1="0" x2="1"><stop stop-color="#22d3ee"/><stop offset="1" stop-color="#a78bfa"/></linearGradient></defs>
      <rect x="1" y="1" width="958" height="276" rx="18" fill="#050b18" stroke="#263b59"/>
      <text x="24" y="31" fill="#f8fafc" font-family="Inter,Segoe UI,Arial" font-size="16" font-weight="800" letter-spacing="1.5">GITHUB TELEMETRY</text>
      <text x="936" y="31" fill="#22d3ee" font-family="Inter,Segoe UI,Arial" font-size="10" font-weight="700" text-anchor="end">● LIVE API · REFRESHED PER REQUEST</text>
      ${tiles}
      <text x="24" y="179" fill="#9fb4d0" font-family="Inter,Segoe UI,Arial" font-size="10" font-weight="700" letter-spacing="1">CONTRIBUTION ACTIVITY · LAST 30 DAYS</text>
      <line x1="24" y1="220" x2="354" y2="220" stroke="#263b59"/>
      ${bars}
      <text x="390" y="190" fill="#9fb4d0" font-family="Inter,Segoe UI,Arial" font-size="10" font-weight="700" letter-spacing="1">CODE LANGUAGES</text>
      ${languageText}
      <text x="390" y="${210 + languageLines.length * 21 + 9}" fill="#64748b" font-family="Inter,Segoe UI,Arial" font-size="10">365D commits: ${number(data.commitsLast365Days)}  ·  Reviews: ${number(data.reviews)}  ·  Contributed repos: ${number(data.contributedRepositories)}  ·  Private contributions: ${number(data.privateContributions)}  ·  Public repos: ${number(data.publicRepositories)}</text>
      <text x="936" y="${svgHeight - 12}" fill="#64748b" font-family="Inter,Segoe UI,Arial" font-size="9" text-anchor="end">UPDATED ${updated}</text>
    </svg>`;
    return res.status(200).send(svg);
  } catch (error) {
    console.error("GitHub telemetry SVG failed:", error);
    return res.status(502).send('<svg xmlns="http://www.w3.org/2000/svg" width="960" height="90"><rect width="960" height="90" rx="14" fill="#101827"/><text x="480" y="50" text-anchor="middle" fill="#fca5a5" font-family="Arial" font-size="15">GITHUB TELEMETRY API UNAVAILABLE</text></svg>');
  }
}
