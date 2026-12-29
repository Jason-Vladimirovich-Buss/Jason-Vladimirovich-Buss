# Self-hosted profile views counter

A custom animated SVG counter for the GitHub profile README. It uses a Cloudflare Worker and a SQLite-backed Durable Object. There is no Komarev, Shields.io, or third-party counter API.

## What it does

- Increments a persistent total on each request to `/views.svg`.
- Uses a Durable Object transaction to avoid lost increments during concurrent requests.
- Generates the SVG itself in the Worker, matching the profile's navy / cyan / blue / violet design.
- Exposes `/health` for a non-counting health check.

## Deploy once

A Cloudflare account is required for hosting this endpoint. GitHub Pro does not include a public HTTP runtime or persistent counter database.

1. Create or sign in to a Cloudflare account: https://dash.cloudflare.com/
2. Install Node.js (LTS) on your computer.
3. Open this directory in a terminal.
4. Run:

   ```bash
   npm install
   npx wrangler login
   npm run deploy
   ```

5. Cloudflare prints a URL similar to `https://jvb-profile-counter.YOUR-SUBDOMAIN.workers.dev`.
6. Test `https://YOUR-WORKER-URL/health`, then open `https://YOUR-WORKER-URL/views.svg`.

The first deployment creates the Durable Object storage automatically through the migration in `wrangler.jsonc`.

## Optional: deploy automatically from GitHub Actions

The repository includes `.github/workflows/deploy-profile-counter.yml`. To enable it:

1. In Cloudflare, create an API token with permission to deploy Workers and manage Durable Objects for the account.
2. In the GitHub repository, open **Settings → Secrets and variables → Actions → New repository secret**.
3. Name the secret `CLOUDFLARE_API_TOKEN` and paste the token.
4. Run **Actions → Deploy profile views counter → Run workflow**, or push a change under `profile-counter/`.

The first deployment provisions the Durable Object migration. Keep the token secret; never commit it to the repository.

## Connect it to the profile README

Replace the existing local profile-views image in the root `README.md` with:

```html
<img src="https://YOUR-WORKER-URL/views.svg" alt="Live profile views" />
```

Use the exact Worker URL printed by the deploy command. Do not include the placeholder text.

## Counting notes

The number is the count of requests that reach the Worker, not a guaranteed count of every human profile visit. GitHub and intermediary image caches, browser caching, crawlers, and repeated image loads can affect the relationship between requests and profile-page visits. The endpoint disables its own cache, but it cannot control GitHub's image proxy behavior.

The counter stores only an aggregate number; it does not persist visitor IP addresses or user-agent strings. A public endpoint can be requested by bots or directly by anyone, so this is a public request counter rather than an authenticated analytics system.
