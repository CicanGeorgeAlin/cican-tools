# CICAN SitePilot

A lightweight website-diagnostics interface built around Google PageSpeed Insights / Lighthouse.

## Current status

**Prototype — not yet deployed as a public audit service.**

The repository contains:
- `index.html`: static interface for submitting a public website URL and displaying audit results.
- `worker.js`: Cloudflare Worker API that requests PageSpeed Insights and returns selected Lighthouse scores and metrics.
- `wrangler.toml`: Cloudflare Workers static-assets configuration.

The audit form calls the same-origin endpoint `POST /api/audit`. It will not work on GitHub Pages alone: the Cloudflare Worker and static assets must be deployed together, and the Worker must receive the `PAGESPEED_API_KEY` secret.

## Deployment

Follow [DEPLOYMENT.md](DEPLOYMENT.md) before publishing. In particular:
1. Create and configure a Google PageSpeed Insights API key.
2. Deploy this repository as a Cloudflare Worker with static assets using Wrangler.
3. Add the API key as a Worker secret; never commit it to this repository.
4. Configure abuse protection and test the public endpoint before sharing it.
5. Verify the deployed homepage and a real audit from a separate browser.

## Scope and limitations

- Reports the four Lighthouse categories: performance, accessibility, best practices and SEO.
- Shows selected lab metrics returned by Lighthouse.
- Scores are diagnostic measurements, not Google ranking factors or guarantees.
- A Lighthouse SEO score is not a complete SEO audit.
- No claim is made that the service has been independently security-audited or load-tested.

## Development

The project currently has no build step or package manifest. The static files and Worker are deployed using the Wrangler configuration in `wrangler.toml`.

Do not add API keys, Cloudflare tokens, passwords or other secrets to source files, commits, issues or screenshots.
