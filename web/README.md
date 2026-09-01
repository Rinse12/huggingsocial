# huggingsocial.co landing page

Static site, no build step: `index.html`, `style.css`, `main.js`.

## Placeholders to fill in

| Placeholder | Where | Get it from |
|---|---|---|
| `BUTTONDOWN_API_KEY` | Worker secret (not in the repo) | Buttondown → Settings → API. Set with `npx wrangler secret put BUTTONDOWN_API_KEY` or in the Cloudflare dashboard (Workers → huggingsocial → Settings → Variables and Secrets). The form posts to our own `/api/subscribe` (`worker.js`), which creates the subscriber via Buttondown's API with `type: unactivated` (double opt-in stays on), the checked boxes joined into `metadata.interests` (Buttondown tags need a paid plan), and the free-text field as `metadata.note`. Your Buttondown username never appears in the page. |

## Deploy (Cloudflare Workers, static assets)

`wrangler.jsonc` at the repo root points Workers at `web/`. The Cloudflare project is connected to
`Rinse12/huggingsocial`, branch `master`, no build command, deploy command `npx wrangler deploy`.
Custom domain: project → Domains → add `huggingsocial.co`.

Preview locally with `python3 -m http.server -d web 8000`.

## Analytics

Two layers, neither of which sets a cookie or loads a third-party script into the page:

- **Cloudflare Web Analytics** is enabled on the zone with automatic snippet injection, so there is
  no analytics tag in `index.html`. It covers pageviews, referrers, countries and web vitals.
- **`POST /api/e`** (`worker.js`) is our own beacon, sent by `main.js`. It covers what Web Analytics
  can't see: scroll depth in quarters, which CTA was clicked and where it lives on the page, signup
  submissions, which FAQ entries get opened, and clicks out to GitHub. It records no IP, no user
  agent and no identifier - just the event, a short label, the path and the referring site.

  Rows go to the Workers Analytics Engine dataset `huggingsocial_events` (binding `ANALYTICS` in
  `wrangler.jsonc`), queryable through the Analytics Engine SQL API. The binding is optional in
  code: without it the endpoint returns 204 and writes nothing, so the site still deploys.
