# CICAN SitePilot

A lightweight website-diagnostics interface built around Google PageSpeed Insights / Lighthouse.

## Current status

**Prototype — ready for Cloudflare deployment configuration and live testing; not yet deployed as a public audit service.**

The repository contains:
- `public/index.html`: static interface for submitting a public website URL and displaying audit results.
- `worker.js`: Cloudflare Worker API that requests PageSpeed Insights and returns selected Lighthouse scores and metrics.
- `wrangler.toml`: Cloudflare Workers static-assets and approximate per-connection rate-limit configuration.

The audit form calls the same-origin endpoint `POST /api/audit`. It will not work on GitHub Pages alone: deploy the Worker and `public/` static assets together.

## Deployment

Recommended: follow [CLOUDFLARE-SETUP.md](CLOUDFLARE-SETUP.md) to connect GitHub directly to Cloudflare Workers Builds without using a local terminal. The [technical deployment checklist](DEPLOYMENT.md) is also available. A PageSpeed API key is optional for initial low-volume testing, but Google recommends a key for frequent automated queries. Never commit a key to this repository. The Worker rate-limits each connecting IP to five requests per minute per Cloudflare location; this is approximate protection, not a strict global quota.

## Scope and limitations

- Reports the four Lighthouse categories: performance, accessibility, best practices and SEO.
- Shows selected lab metrics returned by Lighthouse.
- Scores are diagnostic measurements, not Google ranking factors or guarantees.
- A Lighthouse SEO score is not a complete SEO audit.
- PageSpeed API quotas apply; add and restrict an API key if usage grows.
- Rate limits are approximate and local to Cloudflare locations.
- No claim is made that the service has been independently security-audited or load-tested.

## Development and tests

The Cloudflare Wrangler configuration is validated in CI with `npx wrangler deploy --dry-run`. The static site is served from `public/`; the Worker entry point is `worker.js`. Wrangler deploys both together.

Run the automated Worker tests with `npm test`. GitHub Actions runs these tests, checks Worker syntax and validates the Wrangler deployment configuration with a dry run on pushes and pull requests. The tests cover request methods, origin checks, missing/denied rate limiting, invalid targets, optional API-key behaviour, Lighthouse response mapping and static asset forwarding.

Do not add API keys, Cloudflare tokens, passwords or other secrets to source files, commits, issues or screenshots.
