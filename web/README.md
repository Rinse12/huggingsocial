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

Analytics: Cloudflare Web Analytics is enabled on the zone with automatic snippet injection, so
there is no analytics tag in `index.html`.

Preview locally with `python3 -m http.server -d web 8000`.
