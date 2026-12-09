# CICAN SitePilot — deployment checklist

This project is configured for Cloudflare Workers with static assets. GitHub Pages alone cannot serve the `/api/audit` Worker route used by the frontend.

## 1. Prerequisites

- A Cloudflare account with Workers enabled.
- Node.js and npm on the deployment computer.
- Wrangler CLI (run through `npx wrangler`).
- A Google Cloud project with the PageSpeed Insights API enabled.
- A Google API key stored securely; do not put it in source control.

## 2. Configure the Google API key

Create an API key in Google Cloud and enable the PageSpeed Insights API for its project. Restrict the key to the PageSpeed Insights API where the Google Cloud console offers that restriction.

From the repository directory, authenticate Wrangler and store the key as a Worker secret:

```bash
npx wrangler login
npx wrangler secret put PAGESPEED_API_KEY
```

Paste the key only into Wrangler's secure prompt. Do not put it in `wrangler.toml`, HTML, JavaScript, README files or GitHub commits.

## 3. Deploy the site and Worker together

The current `wrangler.toml` declares `worker.js` as the entry point and the repository root as static assets. From the repository directory:

```bash
npx wrangler deploy
```

Follow Wrangler's output for the deployed Worker URL. The frontend calls the relative path `/api/audit`, so the static assets and Worker must share that deployed origin.

## 4. Abuse protection — required before public promotion

The current Worker has no per-user rate limit or bot challenge. Because the endpoint uses a metered external API, do not promote the audit form publicly until a Cloudflare rate-limiting control (or equivalent abuse protection) is configured and tested.

Recommended initial policy: a modest per-IP limit with a clear retry message, plus monitoring of PageSpeed API quota and errors. Avoid collecting or retaining submitted website URLs beyond what is necessary to process the audit.

## 5. Production verification

After deployment, verify all of the following:

- The deployed homepage loads over HTTPS.
- A normal public HTTPS website returns four numeric category scores or an explicit unavailable value.
- Invalid URLs are rejected.
- Local/private-network targets are rejected by the Worker validation.
- Missing API configuration returns a clear service-unavailable message.
- Google API quota and error responses are handled without exposing the API key.
- Repeated requests are limited by the configured abuse protection.
- The audit works from a separate browser/device, not only an authenticated development session.

Only after these checks pass should CICAN Marketing Lab describe SitePilot as a live tool. Until then, label it as a prototype / in development.

## 6. Current known implementation details

- Frontend endpoint: `POST /api/audit`.
- Required Worker secret: `PAGESPEED_API_KEY`.
- Static asset directory: repository root.
- Worker entry point: `worker.js`.
- Configuration: `wrangler.toml`.

This checklist documents the intended deployment path; it does not mean that a Cloudflare deployment, API key, rate limit or production test has already been completed.

## Additional input-safety checks

The audit form builds result elements with DOM APIs and assigns API-returned values through `textContent`, rather than concatenating those values into HTML. This reduces the risk of interpreting returned text as markup.

The Worker rejects URLs with embedded credentials, non-web protocols, non-standard ports, common private/reserved IPv4 ranges, IPv6 literal hosts and common local-only hostnames. These checks are defensive input validation, not a complete guarantee against every DNS or upstream network edge case. Keep platform-level abuse protection enabled and test the rejection cases before public release.
