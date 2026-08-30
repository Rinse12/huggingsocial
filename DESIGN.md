# HuggingSocial — technical design

Status: draft, decisions recorded from the initial brainstorm (Aug 2026). Open items live in [TODO.md](TODO.md).

## 1. Layers

| Layer | Technology | Responsibility |
|---|---|---|
| Social / index | BitSocial (IPFS/libp2p, communities keyed by public key) | Hubs, model listings, comments, votes, moderation, signatures |
| Bulk transfer | BitTorrent (libtorrent on desktop; WebTorrent hybrid for web), plus HTTP mirrors and optionally IPFS | Moving model weights |
| Search | bitsocial-indexer instances (remote or local) | Full-text and faceted search across hubs |
| Client | Fork of Seedit / 5chan: web app with light in-browser P2P node (Helia); desktop apps (Electron/Tauri) embed a full Kubo node for the BitSocial side plus a torrent engine for weights | Everything the user touches |

BitSocial carries only text, so it holds the *manifest and discussion*; bytes never go through it.

## 2. Hubs

- A hub is a BitSocial community: a keypair whose operator node validates posts and publishes the
  community state. Each hub sets its own rules and anti-spam challenge (captcha, allowlist, token gate, …).
- Hubs distribute links and host discussion. **Hubs are not required to seed or host weights.**
  This keeps bootstrapping cheap: on day one a listing's only source may be a Hugging Face URL.
- A hub may optionally offer "donate → seedbox", where donations to the hub fund an operator-run seeder
  for the listed models. Optional feature, not part of the protocol.
- HuggingSocial ships no default hub. Users add hubs; the client may show a suggested list (see hub discovery in TODO).

## 3. Model listing (post) schema

A listing is a BitSocial post whose body carries a JSON manifest:

```json
{
  "name": "org/model-name",
  "version": "1.2.0",
  "license": "apache-2.0",
  "base_model": "org/base",
  "tags": ["text-generation", "gguf", "q4_k_m"],
  "card_md": "...markdown model card...",
  "funding": [
    { "type": "github", "value": "https://github.com/sponsors/org" },
    { "type": "ko-fi",  "value": "https://ko-fi.com/org" },
    { "type": "btc",    "value": "bc1q..." }
  ],
  "files": [
    { "path": "model-00001-of-00002.safetensors", "size": 4999999999, "sha256": "..." }
  ],
  "sources": [
    { "type": "http",   "url": "https://huggingface.co/org/model/resolve/main/..." },
    { "type": "magnet", "uri": "magnet:?xt=urn:btih:..." },
    { "type": "ipfs",   "cid": "bafy..." }
  ]
}
```

- **Author signature** (BitSocial post signature) = "this publisher released it".
- **Hub operator signature** (BitSocial acceptance) = "this hub accepted it".
- **Versioning:** each version is immutable (its checksums/infohash). "Latest" is the publisher's most recent
  signed state; the client shows the version list from the publisher's posts.
- **`funding`** (optional): `{ type, value, ...future props }[]` — the author's sponsor links / addresses. The client
  renders them as links (icon/QR per known `type`, plain link for unknown types). No payment logic in v1; direct
  tipping arrives with BitSocial's tipping feature and its tip messages on posts. Tip totals are never a ranking input.
- Community members can add sources (e.g. a new magnet) in replies; the client renders these with lower trust
  than sources in the signed listing.

## 4. Verification

- Verification is **entirely client-side**. Whichever source delivers the bytes (HTTP, torrent, IPFS), the client
  hashes each file and compares to `files[].sha256` in the signed listing. A mismatch is a hard failure.
- Because of this, Hugging Face (or any mirror) remains a safe *source* even if untrusted as a *publisher*:
  it cannot swap weights without the checksum failing.
- `hs verify <dir>` verifies files already on disk against a listing.

## 5. Identity

- No linking to real-world identity. Signatures prove that the same key published a series of releases.
- Hubs can run an allowlist challenge so that "posted in `mistral-official`" means "the hub operator vouches
  for this key".
- Publishers anchor their BitSocial address on their website / GitHub / `.bso` name; the client displays that
  link and users verify once (same trust model as GPG keys on a project site).

## 6. Downloading and seeding

- Per listing: **Download** or **Seed & download**. Desktop client has a qBittorrent-style transfers dashboard.
- Default: seed after download with a ratio cap (opt-out). This is what keeps the long tail alive.
- Sources are tried in parallel/fallback; torrents should carry web seeds (`url-list`) pointing at HTTP mirrors
  so a swarm can bootstrap from Hugging Face without re-hosting.
- Web client: WebTorrent peers only reach WebRTC peers, so it needs hybrid seeders to fetch anything; expect
  the web client to be mostly browse/discuss and small downloads.

## 7. CLI / library

- `hs pull org/model[@version]` resolves the listing, downloads from available sources, verifies, and places files
  in a local cache layout that `transformers`, llama.cpp and ollama can load directly.
- This is a v1 requirement: without it HuggingSocial is "a site I visit when HF removed something"; with it, existing tooling downloads over P2P without changes.
- `hs serve` (also embedded in the desktop app) exposes a local HTTP endpoint (default `http://127.0.0.1:8123`) that
  emulates the Hugging Face Hub API from signed listings, so `HF_ENDPOINT=http://127.0.0.1:8123` makes
  `huggingface_hub`, `transformers`, the `hf` CLI and llama.cpp (`-hf`) download over P2P unchanged:
  - `GET /api/models/{repo}[/revision/{rev}]` — synthesized from the manifest (`files[]` → `siblings`, `version` → `sha`,
    `card_md`, `tags`, `license`).
  - `HEAD /{repo}/resolve/{rev}/{path}` — `ETag`/`X-Linked-Etag` = sha256, `X-Linked-Size` from the manifest; answered
    without fetching bytes.
  - `GET /{repo}/resolve/{rev}/{path}` — fetches via `sources[]`, verifies, streams verified bytes (range requests supported).
  - `GET /v2/{repo}/manifests/{tag}` and `/v2/{repo}/blobs/sha256:*` — the registry routes HF exposes for Ollama/llama.cpp,
    so `ollama pull 127.0.0.1:8123/org/model:Q4_K_M --insecure` works. Ollama ignores `HF_ENDPOINT`
    (`hf.co/...` is hard-coded); an upstream env-var patch is a nice-to-have.
  - Auth/upload endpoints return 501.

## 8. Bootstrap hub (HF mirror scraper)

- Open-source scraper, one-command deploy, that mirrors Hugging Face models (and later datasets) into an `hf-mirror`
  hub via an allowlisted bot key: HTTP URL, sha256 from LFS metadata, license, tags, card markdown.
- Attaches magnets when found: Academic Torrents, HuggingBay, sha256 matching.
- Start with top-N repos by downloads; shard into multiple hubs if operator-side scale requires it.
- Run under an identity separate from the project; encourage others to run their own instances.
- The scraper key sets no `author.wallets` and no `funding` of its own, so mirrored listings show no tip UI for the
  mirror operator. If the upstream model card declares sponsor links, copy them into `funding`.
- Side effect: if a repo is removed upstream, the manifest and checksums persist and anyone with the files can add a magnet.

## 9. Search

- The client keeps a configurable list of indexer URLs (bitsocial-indexer instances) and queries several in
  parallel, merging results — the same pattern BitSocial uses for HTTP routers.
- A **local** indexer (`http://localhost:PORT`) is just another entry in that list, so "trust a third party" and
  "trust only yourself" are the same mechanism.
- Indexer results are hints only: the client fetches the real post from the hub and verifies signatures, so an
  indexer can omit but not forge.
- Web client: remote indexers plus in-memory search over already-loaded feeds.
- Indexers should parse the manifest for faceted search: base model, parameter count, quantization, license, size, has-magnet.

## 10. Scope

- v1: models only. Datasets later (same schema, bigger torrents). Never Spaces / hosted inference.
- We build and publish the client and tooling only. We host no hubs, indexers or weights.
