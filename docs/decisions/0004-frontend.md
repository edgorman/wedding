# 4. The frontend

## Context

The site is one page that has to serve every environment from one build. Its Worker is also the only way to reach the backend.

## Decision

- **Hosting.** `services/frontend` builds to static `dist/`, served by a Cloudflare Worker with static assets.
  - `worker/index.js` runs first on every request except `/assets/*`, which stays free and outside the Worker's limits.
  - The Worker serves `robots.txt` and `sitemap.xml`, and marks every host other than production `noindex` (SEO-1, [8](0008-behaviour-contract.md)).
- **The Worker is the API's only ingress.** It forwards `/api/*` to `backendUrl` without the prefix, so the browser calls its own origin and there is no CORS. Each request carries `X-Serverless-Authorization`, an ID token for `backendUrl`. The Worker signs a JWT with the `worker-<env>` key in its `GCP_INVOKER_KEY` secret, exchanges it at Google's token endpoint, and caches the result per isolate. A client's own copy of the header is dropped.
- **Rate limits are the Worker's** `IP_LIMITER` binding in `wrangler.jsonc`: 120 requests a minute per `CF-Connecting-IP` on `/api/*`. Keys carry the hostname, so staging and production count apart.
- **Runtime configuration.** The bundle holds nothing environment-specific. `config.json`, written next to it at deploy time, carries `backendUrl` (read only by the Worker), `siteUrl` (always production's), `siteName`, `version`, `environment` and `githubRepo`. The page uses it to say when it is a test copy.
  - Locally, Vite proxies `/api` to `BACKEND_URL` (default `http://localhost:8080`).
- **Types.** `src/gen` holds the API types ([2](0002-api-contract.md)).
- **Security headers.** `public/_headers` sets a Content-Security-Policy with no inline scripts.
- **Smoke test.** `e2e/*.e2e.ts` is a read-only Playwright smoke test that runs against staging after each deploy. `npm test` doesn't pick it up.

## Consequences

- Anything that differs per environment goes in `config.json`, not a `VITE_` variable.
- The Worker's `GCP_INVOKER_KEY` is a long-lived key ([7](0007-infrastructure.md)). Every deploy re-sends the current one.
