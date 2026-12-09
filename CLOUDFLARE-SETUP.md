# Connect CICAN SitePilot to Cloudflare — GitHub deployment

This is the recommended deployment route. Cloudflare Workers Builds can connect directly to GitHub and deploy the Worker automatically whenever the selected branch receives a push.

## Before you start

- Sign in to your Cloudflare account.
- Make sure you can administer your GitHub repository `CicanGeorgeAlin/cican-tools`.
- This project is already prepared with `wrangler.toml`, a pinned Wrangler version, a public asset directory and a Worker rate-limit binding.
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
9. Leave the build command empty; use `npx wrangler deploy` as the deploy command.
10. Save and deploy.

Cloudflare should read `wrangler.toml`, create the configured static asset and rate-limit bindings, and deploy the Worker. Keep the default `workers.dev` subdomain enabled: **you do not need to buy or connect a custom domain for this first deployment**. Cloudflare provides a `workers.dev` subdomain for getting started. If Cloudflare reports a rate-limit namespace conflict, stop and report the exact error; do not randomly change production settings.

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
