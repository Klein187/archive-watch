# Archive Watch

Paste an archive.org account, collection or item link and watch everything in air-date order, right in the page — resume spots, autoplay into the next post, and watched marks.

- Site: https://klein187.github.io/archive-watch/
- `index.html` — the whole page (GitHub Pages)
- `worker/` — Cloudflare Worker: fetches archive.org data for the page and stores sync state in KV
- `.github/workflows/deploy-worker.yml` — deploys the worker when `worker/` changes (needs a `CLOUDFLARE_API_TOKEN` secret; optional `CLOUDFLARE_ACCOUNT_ID`), creates the KV namespace if needed, and writes the worker URL into `index.html`

Nothing is hosted here; videos stream from archive.org.
