# Nafsi Health — Next.js preview

This repository serves the Nafsi Health preview using Next.js and React. It is a migration in progress: many components and assets are generated from saved WordPress/Elementor pages, alongside portions already extracted into structured content and React components. It is not yet a complete native rebuild or a live CMS.

## Run locally

Use Node.js 24, then run:

```sh
npm ci
npm run build
npm start
```

The local site runs at `http://127.0.0.1:3107/`. For development, use `npm run dev`. Source-fetch commands contact WordPress and must respect the requirement of no more than one request in flight.

## Preview limitations

- Content is primarily a snapshot. Updating WordPress does not automatically update this project, and therapist detail snapshots need verification against the approved data source.
- Preview newsletter submissions are stored in SQLite. An email delivery or mailing-list provider is not connected or verified by this repository.
- The separate local CMS prototype is not connected to audit for publishing and is not ready for production use.
- Audit is intentionally blocked from indexing. `robots.txt` and page-level `noindex` also need an explicit, tested production configuration before a future launch; changing nginx alone would not make the site indexable.
- The preview sitemap index still references the WordPress sitemap domain. The preview's `page-sitemap.xml` contains known profile URLs, but is a static snapshot, not an automatically synchronized sitemap.
- Crisis information requires clinical verification: the QA notes flag the current WordPress text and number, while the later requested preview copy matches WordPress. Do not infer that these claims have been independently verified.
- Visual and functional parity across all routes and devices has not been established. See `AUDIT-BASELINE.md` and verification artifacts for context; historical captures are not proof of the current deployment.

## Checks

There is no `npm run verify` script in this checkout. Available checks include:

```sh
node --test tests/newsletter-flow.test.mjs
node --test lib/profile-metadata.test.mjs lib/profile-arabic-years.test.mjs
```

The project also contains browser and visual comparison tools under `tests/` and `tools/visual/`. Run public-site comparisons sequentially and respect the constraint of at most one request in flight. Never use real newsletter subscriptions as test data.

The live WordPress site, its database, Novomed, shared services, and DNS must remain unchanged when working on audit. Inspect the active audit release and back up its state before any preview deployment.
