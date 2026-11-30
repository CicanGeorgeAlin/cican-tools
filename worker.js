const ALLOWED_CATEGORIES = ["performance", "accessibility", "best-practices", "seo"];
const METRICS = [
  ["first-contentful-paint", "First Contentful Paint"],
  ["largest-contentful-paint", "Largest Contentful Paint"],
  ["total-blocking-time", "Total Blocking Time"],
  ["cumulative-layout-shift", "Cumulative Layout Shift"],
  ["speed-index", "Speed Index"],
  ["interactive", "Time to Interactive"]
];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    }
  });
}

function isPublicWebUrl(value) {
  try {
    const u = new URL(value);
    if (!["http:", "https:"].includes(u.protocol)) return false;
    const host = u.hostname.toLowerCase();
    if (!host || host === "localhost" || host.endsWith(".localhost") ||
        host.endsWith(".local") || host === "0.0.0.0" ||
        host === "127.0.0.1" || host === "::1" ||
        /^10\./.test(host) || /^192\.168\./.test(host) ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/audit") {
      if (request.method !== "POST") return json({ error: "Use POST for website audits." }, 405);
      const origin = request.headers.get("Origin");
      if (origin) {
        try {
          if (new URL(origin).host !== url.host) return json({ error: "Cross-origin requests are not allowed." }, 403);
        } catch { return json({ error: "Invalid request origin." }, 403); }
      }
      if (!env.PAGESPEED_API_KEY) {
        return json({ error: "The audit service is not configured yet. The site administrator must add the PageSpeed API key in Cloudflare." }, 503);
      }
      let body;
      try { body = await request.json(); } catch { return json({ error: "Invalid request body." }, 400); }
      const target = typeof body.url === "string" ? body.url.trim() : "";
      if (target.length > 2048 || !isPublicWebUrl(target)) {
        return json({ error: "Enter a valid public http or https website address." }, 400);
      }
      const api = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
      api.searchParams.set("url", target);
      api.searchParams.set("key", env.PAGESPEED_API_KEY);
      for (const category of ALLOWED_CATEGORIES) api.searchParams.append("category", category);
      try {
        const upstream = await fetch(api.toString(), { headers: { "Accept": "application/json" } });
        const payload = await upstream.json().catch(() => ({}));
        if (!upstream.ok) {
          const message = payload?.error?.message || "Google PageSpeed could not complete this audit.";
          const status = upstream.status === 429 ? 429 : upstream.status === 400 ? 400 : 502;
          return json({ error: message }, status);
        }
        const lighthouse = payload.lighthouseResult || {};
        const categories = lighthouse.categories || {};
        const audits = lighthouse.audits || {};
        const scores = Object.fromEntries([
          ["performance", categories.performance?.score],
          ["accessibility", categories.accessibility?.score],
          ["bestPractices", categories["best-practices"]?.score],
          ["seo", categories.seo?.score]
        ].map(([key, value]) => [key, typeof value === "number" ? Math.round(value * 100) : null]));
        const metrics = Object.fromEntries(METRICS.map(([key, label]) => [key, {
          label,
          displayValue: audits[key]?.displayValue || null,
          numericValue: audits[key]?.numericValue ?? null
        }]));
        return json({ url: target, fetchedAt: new Date().toISOString(), scores, metrics });
      } catch {
        return json({ error: "The audit service could not be reached. Please try again shortly." }, 502);
      }
    }
    return env.ASSETS.fetch(request);
  }
};
