# TODO

Open work and undecided questions. Decisions already made are in [DESIGN.md](DESIGN.md).

## Pre-build (gauge interest)
- [x] Landing page + newsletter signup (`web/`, placeholders for Buttondown username + Cloudflare analytics token, see `web/README.md`). Checkboxes after email: volunteer as dev (TS/libp2p), dev (Rust/libtorrent),
      design, run a hub, run an indexer, run a seedbox / just seed, **I publish models and want to receive
      tips/sponsorship** (supply), **I'd tip authors of models I use** (demand). "Run a hub/seedbox" count is the key
      metric; the publisher checkbox measures the indie-dev monetization story.
      One monetization line on the page, labeled roadmap, nothing more:
      > Model authors can be supported directly by the people who run their models: no platform, no cut. (Roadmap)
      Do not mention BSO, Bitsocial Chain or any token anywhere on the page.
      Show the CLI on the landing page, three snippets:

      ```sh
      # Pull a model over BitTorrent/IPFS and verify it against the signed listing
      hs pull mistralai/Mistral-7B-Instruct-v0.3

      # Seed what you downloaded so the model stays available
      hs seed mistralai/Mistral-7B-Instruct-v0.3
      ```

      ```sh
      # Point HF_ENDPOINT at your local
      # HuggingSocial node and every download is fully P2P, verified, and never touches huggingface.co
      export HF_ENDPOINT=http://127.0.0.1:8123
      hf download mistralai/Mistral-7B-Instruct-v0.3
      llama-server -hf bartowski/Mistral-7B-Instruct-v0.3-GGUF:Q4_K_M
      ```

      ```python
      # Same thing from Python: transformers/huggingface_hub honor HF_ENDPOINT,
      # so existing code works unchanged and the weights arrive over P2P
      import os; os.environ["HF_ENDPOINT"] = "http://127.0.0.1:8123"
      from transformers import AutoModelForCausalLM
      model = AutoModelForCausalLM.from_pretrained("mistralai/Mistral-7B-Instruct-v0.3")
      ```
- [x] Landing page FAQ. Seed with:
      - *Why is a social layer needed?* Hugging Face already takes down models and datasets arbitrarily, and social
        platforms (Reddit, Discord) are the next point of control: one policy change and a model can no longer be linked
        or discussed. With the listings and discussion P2P, nobody can take a model down as long as it is seeded.
      - *What is the social layer?* BitSocial ([bitsocial.net](https://bitsocial.net)): a peer-to-peer social protocol on
        IPFS/libp2p where communities are owned by keypairs, not accounts. Do not mention its planned payment layer/token.
      - *Is this a crypto project / is there a token?* No. HuggingSocial has no token and will not have one.
      - *Who hosts the weights?* Nobody in particular: BitTorrent swarms, HTTP mirrors (incl. Hugging Face), IPFS. We host nothing.
      - *How do I know a download is genuine?* Listings are signed by the publisher; files are checksum-verified locally.
      - *Is this legal?* Client + link-only metadata; no default hub; each hub is responsible for what it accepts.
      - *Can model authors get paid?* Listings carry the author's sponsor links (`funding`); direct tipping comes later
        with BitSocial's tipping feature.
- [ ] Create donation addresses (BTC, ETH, XMR, ETC, USDT with the chain specified, e.g. ERC-20/TRC-20) and write `DONATIONS.md`,
      embedded in README and on the website. Consider a signed message from the project key next to the addresses.

## Design questions
- [ ] **Hub discovery** (deferred): how clients find hubs once there are many. Candidates: a hub-of-hubs BitSocial
      community (`huggingsocial-hubs`) with votes/comments; community-maintained JSON lists (GitHub/.bso) usable as
      `COMMUNITIES_SOURCE` for indexers and addable in client settings.
- [ ] Decide whether the `hf-mirror` scraper mirrors datasets from day one (cheap, same schema) even though the client scope is models-only in v1.
- [ ] Finalize the model manifest schema within BitSocial post schema scope (what goes in body vs. dedicated fields).
- [ ] Ask BitSocial devs: largest community by post count that runs comfortably today; operator cost curve
      (page regeneration + pinning) at 100k to 1M posts. Decides scraper sharding / top-N.
- [ ] Ask BitSocial devs (tipping): when tipping / tip messages on posts ship, tips should be visible on the listing and
      author; HuggingSocial will not use tip totals as a ranking signal.
- [ ] **Monetization (roadmap, not v1):** v1 ships only the `funding` links in the manifest (DESIGN §3). Actual tipping
      waits for BitSocial's tipping feature (unchecked on their roadmap; `author.wallets` field exists in the protocol but
      nothing consumes it for payments yet). Ideas for later: `hs pull` / HF_ENDPOINT proxy nudging "tip the author after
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
