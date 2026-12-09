# CICAN SitePilot — deployment checklist

This project uses Cloudflare Workers with static assets. GitHub Pages alone cannot serve the `/api/audit` Worker route.

## Recommended deployment route

For a no-terminal GitHub connection, follow [CLOUDFLARE-SETUP.md](CLOUDFLARE-SETUP.md). Cloudflare Workers Builds can connect the repository and automatically deploy on pushes. The remaining sections below describe the underlying configuration and checks.

## 1. Prerequisites

- A Cloudflare account with Workers enabled.
- Node.js and npm on the deployment computer.
- Wrangler CLI 4.36.0 or later (use `npx wrangler`).
- Optional: a Google Cloud project with the PageSpeed Insights API enabled and an API key.

## 2. PageSpeed API key — optional at first

Google documents that PageSpeed Insights API requests can be made without an API key. A key is recommended for frequent automated queries. For initial low-volume testing, deploy without the key. If you add one later, restrict it to the PageSpeed Insights API where available and store it as a Worker secret:

```bash
npx wrangler secret put PAGESPEED_API_KEY
```

Paste the key only into Wrangler's secure prompt. Never put it in `wrangler.toml`, HTML, JavaScript, README files or GitHub commits. Monitor Google API quota and errors. If unauthenticated requests are rate-limited by Google, add a restricted key.

## 3. Request protection

The Wrangler configuration declares a Cloudflare Workers Rate Limiting binding:
- Binding: `SITEPILOT_LIMITER`
- Initial limit: 5 requests per 60 seconds, per connecting IP, per Cloudflare location.
- The Worker returns HTTP 429 when the binding reports the limit exceeded.

Cloudflare documents that this limit is approximate and separately applied in each Cloudflare location. It is not a strict global quota. For a small public prototype, it is an initial abuse-control measure; monitor usage and tighten or replace it if the service grows.

## 4. Deploy the site and Worker together

The static frontend is in `public/index.html`; the Worker entry point is `worker.js`. From the repository directory:

```bash
npx wrangler login
npx wrangler deploy
```

Follow Wrangler's output for the deployed Worker URL. The frontend calls the relative path `POST /api/audit`, so the static assets and Worker must share that origin.

## 5. Automated tests

Run the repository's built-in Node.js test suite before deployment:

```bash
npm test
node --check worker.js
```

GitHub Actions also runs these checks on pushes and pull requests.

## 6. Production verification

After deployment, verify all of the following:

- The deployed homepage loads over HTTPS.
- A normal public HTTPS website returns four numeric category scores or an explicit unavailable value.
- Invalid URLs, embedded credentials, non-standard ports and common private/reserved targets are rejected.
- Requests from a different origin are rejected.
- Repeated requests trigger the configured approximate rate limit.
- Google API quota and error responses are handled without exposing the API key.
- The audit works from a separate browser/device, not only an authenticated development session.

Only after these checks pass should CICAN Marketing Lab describe SitePilot as a live tool. Until then, label it as a prototype / in development.

## 7. Important limitations

- Rate limiting is approximate and per Cloudflare location, not a strict global quota.
- The URL checks are defensive validation, not a complete guarantee against every DNS or upstream network edge case.
- Lighthouse scores are diagnostic lab measurements, not search-ranking guarantees.
- A Lighthouse SEO score is not a complete SEO audit.
- This checklist documents intended deployment and tests; it does not mean that a Cloudflare deployment or live audit has already completed.
