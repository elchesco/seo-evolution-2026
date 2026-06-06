# Code companion — SEO evolution 2026 post

Each folder maps to one round of the post's narrative:

```
01-pagemeta-schema/   PageMeta with jsonLd + ogType + hreflang, schema.ts builders
02-llms-and-bots/     llms.txt + explicit AI-bot blocks in robots.txt
03-dynamic-sitemap/   backend endpoints + sitemap-index
04-indexnow/          ping helper + publish hook + key file
05-rum/               web-vitals collector + backend ingest
06-static-snapshots/  post-build per-route HTML patcher
```

## Suggested reading order

1. **`01-pagemeta-schema/`** — the foundation. Every other round
   relies on the JSON-LD plumbing in `PageMeta`.
2. **`02-llms-and-bots/`** — costs an afternoon, unlocks AI-channel
   discovery.
3. **`03-dynamic-sitemap/`** — the highest-leverage backend change.
4. **`04-indexnow/`** — small but visible: new posts in Bing within
   minutes.
5. **`05-rum/`** — independent of everything else; ship in parallel.
6. **`06-static-snapshots/`** — the lightweight Puppeteer alternative.

## Notes

* `06-static-snapshots/` is intentionally simple — it patches the
  static HTML template instead of running a headless browser. Read
  the post's "Round 6" section for the trade-off vs full SSR.
* All builders + endpoints are tested; the test files are not in this
  folder but the test names are quoted in the post for each round so
  you know what to lock down on your own implementation.
* IndexNow's verification key (`04-indexnow/`) must be a fresh value
  per project — never reuse one across deployments. Generate via
  `python -c "import secrets; print(secrets.token_hex(20))"` or
  equivalent.

 