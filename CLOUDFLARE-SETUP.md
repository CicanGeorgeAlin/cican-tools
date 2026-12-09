# Connect CICAN SitePilot to Cloudflare — GitHub deployment

This is the recommended deployment route. Cloudflare Workers Builds can connect directly to GitHub and deploy the Worker automatically whenever the selected branch receives a push.

## Before you start

- Sign in to your Cloudflare account.
- Make sure you can administer your GitHub repository `CicanGeorgeAlin/cican-tools`.
- This project is prepared with `wrangler.toml`, `worker.js`, the `public/` asset directory, a pinned Wrangler version in `package.json`, and a Worker rate-limit binding.
- A PageSpeed API key is optional for the first low-volume test.

## Connect the repository

1. Open the [Cloudflare dashboard](https://dash.cloudflare.com/).
2. Open **Workers & Pages**.
3. Select **Create application**.
4. Choose **GitHub** as the source.
5. If asked, install and authorize the **Cloudflare Workers & Pages** GitHub App. Grant access only to `CicanGeorgeAlin/cican-tools` if Cloudflare offers repository selection.
6. Select the `cican-tools` repository and the `main` branch.
7. Confirm the Worker name is **cican-tools**. It must match the `name` field in `wrangler.toml`.
8. Use the repository root as the root directory.
9. Set the **build command** to `npm install` so Cloudflare installs the Wrangler version pinned in `package.json`.
10. Set the **deploy command** to `npm run deploy`.
11. Keep the root directory as `/`.
12. Save and deploy.

Cloudflare should install the repository dependencies, read `wrangler.toml`, use `worker.js` as the Worker entry point, serve static assets from `public/`, create the configured rate-limit binding, and deploy the Worker. If the build log instead says **Framework: Static**, chooses the repository root (`.`) as the output directory, or creates a new `wrangler.jsonc`, stop: that is not the intended configuration. Keep the default `workers.dev` subdomain enabled: **you do not need to buy or connect a custom domain for this first deployment**. Cloudflare provides a `workers.dev` subdomain for getting started. If Cloudflare reports a rate-limit namespace conflict, stop and report the exact error; do not randomly change production settings.

## Check the build log before accepting deployment

A correct build should show the repository's pinned Wrangler version (currently `4.172.1`) and should deploy from the checked-in `wrangler.toml`. It must not auto-detect a generic Static project or upload the repository root as the assets directory. Confirm the deployment version changes from the previous active version before testing the URL.

## Find the test URL

After a successful build, Cloudflare displays a `workers.dev` URL for the Worker. Open it and confirm the SitePilot page loads over HTTPS.

## Optional PageSpeed API key

For initial low-volume tests, do not add a key. Google documents that the PageSpeed Insights API can be used without one, though a key is recommended for frequent automated queries.

If you later choose to add a key:
1. Open the deployed `cican-tools` Worker in Cloudflare.
2. Open **Settings → Variables and Secrets**.
3. Add a secret named `PAGESPEED_API_KEY`.
4. Paste the key into the secret field and save.
5. Redeploy if Cloudflare asks you to.

Never put the key in GitHub, source code, a public issue or this documentation.

## What to send back

Send only:
- the public `workers.dev` URL Cloudflare gives you; and
- whether the build says **Success** or shows an error.

Do not send account passwords, API tokens, secret values, recovery codes or screenshots that expose them.

## Final checks I will perform

Once the URL is available, I can help verify:
- the homepage loads;
- a valid public website produces Lighthouse scores;
- private or malformed targets are rejected;
- the request limit returns a clear response when reached;
- no secret is exposed in the browser response.

The service must remain labelled as a prototype in CICAN Marketing Lab until these live checks pass.
