/**
 * Self-hosted GitHub profile view counter.
 * The Durable Object serializes increments so concurrent requests are not lost.
 */
export class Counter {
  constructor(ctx) {
    this.ctx = ctx;
  }

  async fetch() {
    const views = this.ctx.storage.transactionSync(() => {
      const current = this.ctx.storage.kv.get("views") ?? 0;
      const next = current + 1;
      this.ctx.storage.kv.put("views", next);
      return next;
    });

    return Response.json({ views }, {
      headers: { "Cache-Control": "no-store" },
    });
  }
}

function renderBadge(views) {
  const value = new Intl.NumberFormat("en-US").format(views);
  const width = Math.max(270, 202 + value.length * 12);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="66" viewBox="0 0 ${width} 66" role="img" aria-label="Profile views: ${value}">
  <defs>
    <linearGradient id="edge" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#22d3ee"><animate attributeName="offset" values="0;0.2;0" dur="4s" repeatCount="indefinite"/></stop>
      <stop offset=".52" stop-color="#3b82f6"/>
      <stop offset="1" stop-color="#c084fc"/>
    </linearGradient>
    <filter id="glow" x="-100%" y="-100%" width="300%" height="300%">
      <feGaussianBlur stdDeviation="3" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect x="2" y="2" width="${width - 4}" height="62" rx="14" fill="#071426" stroke="url(#edge)" stroke-width="2">
    <animate attributeName="stroke-opacity" values=".55;1;.55" dur="3s" repeatCount="indefinite"/>
  </rect>
  <circle cx="23" cy="33" r="4" fill="#22d3ee" filter="url(#glow)">
    <animate attributeName="r" values="3.5;5.5;3.5" dur="1.8s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values=".45;1;.45" dur="1.8s" repeatCount="indefinite"/>
  </circle>
  <g font-family="Arial,Helvetica,sans-serif">
    <text x="40" y="27" fill="#94a3b8" font-size="11" font-weight="700" letter-spacing="2">PROFILE VIEWS</text>
    <text x="40" y="49" fill="#f8fafc" font-size="19" font-weight="700" letter-spacing=".7">${value}</text>
    <text x="${width - 22}" y="39" text-anchor="end" fill="#67e8f9" font-size="10" font-weight="700" letter-spacing="1.2">LIVE</text>
  </g>
  <path d="M8 8H${width - 8}" stroke="#67e8f9" stroke-opacity=".15">
    <animate attributeName="stroke-opacity" values=".05;.35;.05" dur="3s" repeatCount="indefinite"/>
  </path>
</svg>`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method !== "GET") {
      return new Response("Method Not Allowed", {
        status: 405,
        headers: { Allow: "GET" },
      });
    }

    if (url.pathname === "/health") {
      return Response.json({ status: "ok", service: "profile-counter" }, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    if (url.pathname !== "/views.svg") {
      return new Response("Not Found", { status: 404 });
    }

    const id = env.COUNTER.idFromName("jason-vladimirovich-buss-profile");
    const counter = env.COUNTER.get(id);
    const result = await counter.fetch("https://counter/increment");
    const { views } = await result.json();

    return new Response(renderBadge(views), {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        "CDN-Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  },
};
