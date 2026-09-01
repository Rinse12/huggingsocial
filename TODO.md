# TODO

Open work and undecided questions. Decisions already made are in [DESIGN.md](DESIGN.md).

## Pre-build (gauge interest)
- [x] Landing page + newsletter signup (`web/`, see `web/README.md`). Signup form with interest
      checkboxes; the dev/contributor boxes are the ones that matter.
- [x] Landing page FAQ (live in `web/index.html`).
- [x] Analytics: Cloudflare Web Analytics on the zone, plus first-party `POST /api/e` (`worker.js`)
      for scroll depth, CTA clicks, FAQ opens and outbound GitHub clicks. No cookies, no third-party
      script, nothing identifying. See `web/README.md`.
- [ ] Read the first launch numbers before changing the page again: does anyone scroll past the hero,
      which CTA gets used, and do people click through to GitHub (the contributor conversion).

## Design questions
- [ ] **Hub discovery** (deferred): how clients find hubs once there are many. Candidates: a hub-of-hubs BitSocial
      community (`huggingsocial-hubs`) with votes/comments; community-maintained JSON lists (GitHub/.bso) usable as
      `COMMUNITIES_SOURCE` for indexers and addable in client settings.
- [ ] Decide whether the `hf-mirror` scraper mirrors datasets from day one (cheap, same schema) even though the client scope is models-only in v1.
- [ ] Finalize the model manifest schema within BitSocial post schema scope (what goes in body vs. dedicated fields).
- [ ] Ask BitSocial devs: largest community by post count that runs comfortably today; operator cost curve
      (page regeneration + pinning) at 100k to 1M posts. Decides scraper sharding / top-N.
- [ ] **Monetization (roadmap, not v1):** v1 ships only the `funding` links in the manifest (DESIGN §3). Actual tipping
      waits for BitSocial's tipping feature (unchecked on their roadmap; `author.wallets` field exists in the protocol but
      nothing consumes it for payments yet). Ask the BitSocial devs when tipping / tip messages on posts ship; tips should
      then be visible on the listing and the author, but HuggingSocial will not use tip totals as a ranking signal. Ideas for later: `hs pull` / HF_ENDPOINT proxy nudging "tip the author after
      download"; recurring support is out of scope (not a Patreon).
- [ ] Web client downloads: WebTorrent vs. libtorrent swarms, and who runs hybrid seeders?
- [ ] Who runs the first `hf-mirror` hub and under what identity (separate from the project).
- [ ] bitsocial-indexer: contribute an embeddable "indexing library" split, or run it as a sidecar process in the desktop app?
- [ ] Legal posture review (frontend-only, no default hub, link-only metadata).

## Build
- [ ] HF scraper: `/api/models`, `/api/datasets`, LFS sha256; magnet matcher (Academic Torrents, HuggingBay); one-command deploy.
- [ ] Desktop client: fork Seedit/5chan, libtorrent integration, transfers dashboard, local indexer option, HuggingSocial design.
- [ ] CLI/lib: `hs pull`, HF-compatible cache layout, `hs verify`.
- [ ] Web-seed (`url-list`) support in generated torrents.
