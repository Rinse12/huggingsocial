# TODO

Open work and undecided questions. Decisions already made are in [DESIGN.md](DESIGN.md).

## Pre-build (gauge interest)
- [ ] Landing page + newsletter signup. Checkboxes after email: volunteer as dev (TS/libp2p), dev (Rust/libtorrent),
      design, run a hub, run an indexer, run a seedbox / just seed. "Run a hub/seedbox" count is the key metric.
- [ ] Create donation addresses (BTC, ETH, XMR, ETC, USDT — specify chain, e.g. ERC-20/TRC-20) and write `DONATIONS.md`,
      embedded in README and on the website. Consider a signed message from the project key next to the addresses.

## Design questions
- [ ] **Hub discovery** (deferred): how clients find hubs once there are many. Candidates: a hub-of-hubs BitSocial
      community (`huggingsocial-hubs`) with votes/comments; community-maintained JSON lists (GitHub/.bso) usable as
      `COMMUNITIES_SOURCE` for indexers and addable in client settings.
- [ ] Decide whether the `hf-mirror` scraper mirrors datasets from day one (cheap, same schema) even though the client scope is models-only in v1.
- [ ] Finalize the model manifest schema within BitSocial post schema scope (what goes in body vs. dedicated fields).
- [ ] Ask BitSocial devs: largest community by post count that runs comfortably today; operator cost curve
      (page regeneration + pinning) at 100k–1M posts. Decides scraper sharding / top-N.
- [ ] Web client downloads: WebTorrent vs. libtorrent swarms — who runs hybrid seeders?
- [ ] Who runs the first `hf-mirror` hub and under what identity (separate from the project).
- [ ] bitsocial-indexer: contribute an embeddable "indexing library" split, or run it as a sidecar process in the desktop app?
- [ ] Legal posture review (frontend-only, no default hub, link-only metadata).

## Build
- [ ] HF scraper: `/api/models`, `/api/datasets`, LFS sha256; magnet matcher (Academic Torrents, HuggingBay); one-command deploy.
- [ ] Desktop client: fork Seedit/5chan, libtorrent integration, transfers dashboard, local indexer option, HuggingSocial design.
- [ ] CLI/lib: `hs pull`, HF-compatible cache layout, `hs verify`.
- [ ] Web-seed (`url-list`) support in generated torrents.
