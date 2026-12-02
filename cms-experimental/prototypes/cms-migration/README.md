# Offline article migration prototype

This portable prototype turns two **locally supplied** WordPress-style article captures into an English/Arabic draft manifest and can import them to a **new** SQLite file. It never fetches network content, opens WordPress, updates an existing database, creates a review, or publishes. `../cms-foundation/store.mjs` is required. The source files and media must be obtained separately with authorization. Do not add real captures, databases, manifests, personal paths, credentials, or screenshots to the repository.

Requires Python 3 and Node 24 (or a compatible Node version with `node:sqlite`). For a disposable local example, replace the placeholders with absolute paths; `--origin` is compared as a string and is never contacted:

```sh
python3 prototypes/cms-migration/extract.py \
  --en /path/to/en.html --ar /path/to/ar.html \
  --en-path /example/ --ar-path /ar/example/ \
  --origin https://example.test --assets /path/to/local/public \
  --slug example --out /path/to/new-manifest.json

node prototypes/cms-migration/create-drafts.mjs --drafts-only \
  --manifest /path/to/new-manifest.json --en /path/to/en.html --ar /path/to/ar.html \
  --db /path/to/new-drafts.sqlite
```

`extract.py` accepts plain UTF-8 HTML or `.gz` captures, caps decompressed input, requires one article body, one title, and one hero, and checks that the hero is an asset within the provided local asset root. It handles text paragraphs, links, bold text, H2/H3 and simple lists. Unsafe links, unknown markup or mismatched structure are recorded/rejected; unsupported body items produce a manifest for inspection but prevent importing. Never open its untrusted contents as executable HTML. Empty paragraphs are omitted with warnings. The manifest records source page paths and hashes, but omits local file paths. Hashes detect accidental changes; they are not signatures and do not authenticate editorial content.

`create-drafts.mjs` requires `--drafts-only`, rechecks both captures and content hashes and refuses unsupported markup. It creates a new database exclusively with owner-only permissions, writes two draft revisions and provenance, and verifies zero approvals/publications. It never edits a pre-existing database; operate only in private disposable directories. A new SQLite file is an isolated prototype, not an account-authenticated CMS or a deployable migration. Importing into a real application requires a separate, reviewed workflow with identity, authorization, rollback, audit, backups and independent approval.

The content model stores the hero separately and the local article template renders it before the title; responsive variants are not migrated and visual parity is unverified. Source bold paragraphs remain bold rather than being invented as semantic headings. Missing author, reviewer, sources, metadata, alternate routes and other elements are not invented. Each article still requires human verification against the original capture, clinical review when applicable, and visual and functional testing. No screenshot parity, production readiness or launch approval is implied.

Run entirely fictional unit fixtures (temporary files are cleaned up):

```sh
node --test prototypes/cms-migration/migration.test.mjs
```

The local editor preserves an existing hero when either form saves a draft and rejects client-supplied hero fields; it cannot add, replace or remove the hero through its current UI. Changes to a hero still create a revision that needs independent approval. The fictional HTTPS integration test covers preservation and revision conflicts.
