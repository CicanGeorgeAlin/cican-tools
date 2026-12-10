# CICAN SitePilot

A lightweight website-diagnostics landing page that sends visitors to Google's free PageSpeed Insights website.

## Current status

**Live website. The form validates a public URL and opens Google's free PageSpeed Insights report website. SitePilot does not require a Google API key or Google Cloud billing for this workflow.**

The repository contains:
- `public/index.html`: static interface for submitting a public website URL and displaying audit results.
- `worker.js`: Cloudflare Worker serving the static website. The public form no longer calls its PageSpeed API endpoint.
- `wrangler.toml`: Cloudflare Workers static-assets configuration.

The public form validates the entered URL and opens `https://pagespeed.web.dev/analysis?url=...` in the browser. The report is provided by Google PageSpeed Insights. No SitePilot API key, Cloudflare secret, or Google Cloud billing setup is needed for this visitor flow.

## Deployment

The site is already deployed on Cloudflare Workers. The current free workflow delegates the actual audit to Google's public PageSpeed Insights website; it does not use the repository's API integration. No Google API key or billing account is needed for this workflow.

## Scope and limitations

- Google PageSpeed Insights provides its own Lighthouse categories and diagnostic metrics on its report page.
- Scores are diagnostic measurements, not Google ranking factors or guarantees.
- A Lighthouse SEO score is not a complete SEO audit.
- The Google-hosted report page and its availability are controlled by Google.
- No claim is made that the service has been independently security-audited or load-tested.

## Development and tests

The static site is served from `public/`; the Worker entry point is `worker.js`.

Run the automated Worker tests with `npm test`. GitHub Actions runs these tests, checks Worker syntax and validates the Wrangler deployment configuration with a dry run on pushes and pull requests. The tests cover request methods, origin checks, missing/denied rate limiting, invalid targets, optional API-key behaviour, Lighthouse response mapping and static asset forwarding.

Do not add API keys, Cloudflare tokens, passwords or other secrets to source files, commits, issues or screenshots.
