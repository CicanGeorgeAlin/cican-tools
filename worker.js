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
    if (!["http:", "https:"].includes(u.protocol) || u.username || u.password) return false;
    if (u.port && !["80", "443"].includes(u.port)) return false;
    const host = u.hostname.toLowerCase().replace(/\.$/, "");
    if (!host || host === "localhost" || host.endsWith(".localhost") ||
        host.endsWith(".local") || host.endsWith(".internal") ||
        host.endsWith(".test") || host.endsWith(".invalid") ||
        host.endsWith(".example") || host.startsWith("[")) return false;
    const parts = host.split(".");
    if (parts.length === 4 && parts.every(part => /^\d{1,3}$/.test(part) && Number(part) <= 255)) {
      const [a, b] = parts.map(Number);
      if (a === 0 || a === 10 || a === 127 || a >= 224 ||
          (a === 100 && b >= 64 && b <= 127) ||
          (a === 169 && b === 254) ||
          (a === 172 && b >= 16 && b <= 31) ||
          (a === 192 && (b === 0 || b === 168)) ||
          (a === 198 && (b === 18 || b === 19)) ||
          (a === 203 && b === 0)) return false;
      return true;
    }
    return host.includes(".");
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
      if (!env.SITEPILOT_LIMITER) {
        return json({ error: "The audit service is not configured with its request protection. Please try again later." }, 503);
      }
      const clientIp = request.headers.get("CF-Connecting-IP") || "unknown-client";
      const limit = await env.SITEPILOT_LIMITER.limit({ key: clientIp });
      if (!limit.success) {
        return json({ error: "Too many website checks from this connection. Please wait one minute and try again." }, 429);
      }
      let body;
      try { body = await request.json(); } catch { return json({ error: "Invalid request body." }, 400); }
      const target = typeof body.url === "string" ? body.url.trim() : "";
      if (target.length > 2048 || !isPublicWebUrl(target)) {
        return json({ error: "Enter a valid public http or https website address." }, 400);
      }
      const api = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
      api.searchParams.set("url", target);
      if (env.PAGESPEED_API_KEY) api.searchParams.set("key", env.PAGESPEED_API_KEY);
      for (const category of ALLOWED_CATEGORIES) api.searchParams.append("category", category);
      try {
        const upstream = await fetch(api.toString(), { headers: { "Accept": "application/json" } });
        const payload = await upstream.json().catch(() => ({}));
        if (!upstream.ok) {
          const googleMessage = payload?.error?.message || "";
          const quotaExceeded = upstream.status === 429 ||
            /quota exceeded|queries per day|resource_exhausted|rate_limit_exceeded/i.test(googleMessage);
          if (quotaExceeded) {
            return json({
              error: "Google PageSpeed has reached the daily or rate quota for its API project. Configure a project-specific PageSpeed API key in Cloudflare as PAGESPEED_API_KEY, check that project's quota, and try again when capacity is available."
            }, 429);
          }
          const message = googleMessage || "Google PageSpeed could not complete this audit.";
          const status = upstream.status === 400 ? 400 : 502;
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
