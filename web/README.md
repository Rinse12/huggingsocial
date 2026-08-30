# huggingsocial.app landing page

Static site, no build step: `index.html`, `style.css`, `main.js`.

## Placeholders to fill in

| Placeholder | Where | Get it from |
|---|---|---|
| `BUTTONDOWN_USERNAME` | `index.html`, form `action` | Buttondown → Settings → username. The form posts to Buttondown's embed endpoint; each checkbox becomes a `tag`, the free-text field becomes `metadata.note`. Keep double opt-in on. |

## Deploy (Cloudflare Workers, static assets)

`wrangler.jsonc` at the repo root points Workers at `web/`. The Cloudflare project is connected to
`Rinse12/huggingsocial`, branch `master`, no build command, deploy command `npx wrangler deploy`.
Custom domain: project → Domains → add `huggingsocial.app`.

Analytics: Cloudflare Web Analytics is enabled on the zone with automatic snippet injection, so
there is no analytics tag in `index.html`.

Preview locally with `python3 -m http.server -d web 8000`.
