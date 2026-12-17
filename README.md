# Nafsi Health — Next.js preview

The local candidate renders all 104 existing public sitemap URLs with native Next.js App Router and React components. Public pages no longer use the saved Elementor layout renderer, jQuery, Elementor scripts, or Elementor/Astra styles. Historical source snapshots and migration tools remain for reference; they are not the active UI. Payload integration is local and must pass its integration checks before deployment. This is not proof of pixel-perfect parity or evidence of a deployment.

## Run locally

Use the Node version in `.nvmrc` (24.22.3), then run:

```sh
npm ci
cp .env.example .env.local
npm run cms:importmap
npm run cms:seed
npm run build
npm start
```

Set a securely generated, unguessable `PAYLOAD_SECRET` in the untracked `.env.local` before starting the CMS. Set `NAFSI_CMS_ORIGIN` to the actual local server origin. The local site runs at `http://127.0.0.1:3107/`. For development, use `npm run dev`. Source-fetch commands contact WordPress and must respect the requirement of no more than one request in flight.

### Local Payload workflow

The official Payload admin is at `/admin`; its API is under `/api/cms`. Authentication, password hashing, login locking and drafts use Payload, not the old custom-login prototype. SQLite is local-only under `.cms/` unless `PAYLOAD_DATABASE_URL` is explicitly configured. Do not deploy this local database or local environment file.

`npm run cms:seed` imports existing biographies, articles, news and legal text as **unpublished drafts** and creates 17 empty English service/cost-guide drafts. It never overwrites an existing CMS document, approves content, creates staff accounts, or publishes a launch page. The two planned filtered directories and unknown Arabic launch slugs are not fabricated. Homepages and structured archives/directories are not edited through this article editor.

The first local Payload account is an administrator. Administrators can assign editors and clinical reviewers. Editors can save drafts, but health content requires publication by a clinical-reviewer account with that person's real display name. Articles additionally require a real author and sources. Review identity/time come from the approving account, not editable attribution fields. Administrators do not automatically gain clinical publishing permission. Public queries exclude drafts; editing a published page as a draft must not change its public version.

With `NAFSI_CMS_ENABLED=true`, published CMS biographies, metadata and article/legal/service bodies are read on server requests without a rebuild. Existing snapshots remain the fallback until a particular page has been reviewed and published. This is dynamic SSR, not ISR. Education/experience fields, homepage sections, directory configuration, uploads, production database backups, staff onboarding and password-reset email delivery remain outside this integration's completed scope.

`npm run verify:cms` runs access-policy checks and a real Payload integration test in a temporary database with fictional `example.invalid` accounts. It tests login, privilege restrictions, draft isolation, publication and persistence. Never run tests with real staff credentials or real subscriber addresses.

For an approved remote preview, set `NAFSI_PREVIEW_AUTH_REQUIRED=true`, `NAFSI_PREVIEW_USERNAME`, and a random `NAFSI_PREVIEW_PASSWORD` of at least 20 characters. Missing/weak required credentials fail closed with 503; incorrect credentials receive 401. Protection covers pages, API, sitemap, assets and Next data. Leave it disabled only on an isolated localhost preview. Enable HTTPS and never put these secrets in Git or reports. These settings do not deploy or protect the currently live audit host by themselves.

The QA-requested unapproved insurance, 24/7 support, testimonial and review-volume claims are withheld from the native homepages. The disputed 68%, 62% and 45% statistics and licensing superlative are excluded from native article output and metadata without inventing sources. Historical captures are retained unchanged. These are intentional editorial differences from WordPress, not visual regressions to restore.

## Preview limitations

### Native App Router migration — 11 December 2026, local candidate

All 104 existing sitemap URLs render through native Next App Router server/client components under `app/(native-en)` and `app/(native-ar)`: 50 profiles, two directories, two homepages, 22 articles, 14 news pages, 12 listing/archive pages, and two legal pages. The legacy Pages Router catch-all and custom document have been removed. The generated sitemap is also an App Router route handler. Arabic profile URLs retain their approved spelling through rewrites to an internal ASCII route.

The public directory loads the roster from `GET https://api.nafsihealth.com/api/public/therapists?page=1&pageSize=20` and subsequent pages. Next.js renders the first page on the server. React handles filtering and pagination locally. The original English and Arabic ID links, including `/المعالج/?id=…`, redirect to the registered slug in the requested language.

For each registered profile, dynamic SSR requests `GET https://api.nafsihealth.com/api/public/therapists/{id}/profile` through the shared serial request queue. Both languages share the same five-minute cached response. A published Payload biography takes precedence. If the service is slow or unavailable, the page uses directory fields and saved profile sections while the request finishes. A request for a new or invalid ID cannot create a profile.

Run `node tools/source/refresh-public-profiles.mjs` to refresh the fallback text before a release. The script saves only sections that differ from the original capture in `content/native/profile-updates.json`. Review the diff against the public pages in both languages. The archive, portraits, booking links and CMS content are unchanged.

`node tools/verify/native-architecture.mjs /absolute/output.json`, with `NAFSI_LOCAL_URL` set to the local production server, requires all 104 routes to use native components, one H1, MedicalOrganization schema, and no legacy widgets or script/style assets. `tests/native-content.test.mjs` additionally checks full article-text preservation, local images, responsive archive data, metadata, and the absence of captured-HTML rendering in active native components. These are architecture/content checks, not a claim of visual parity.

The 11 December continuation passed 310 offline tests across 85 files. A fresh local production HTTP run covered all 104 native routes, 208 page responses with desktop/mobile user agents, 32 approved-metadata checks, and 59 redirect/status cases without errors. User-agent checks are not mobile visual tests. Payload has a separate real-database integration test, including production Next rendering, draft isolation, publication, sitemap inclusion and restart persistence. Preview authentication is separately checked over HTTP, including static assets and APIs. The original eight browser/network test files remain excluded from the offline count, not counted as passes.

The latest browser interaction check at 1280 × 720 retained an expanded Arabic FAQ after filtering to two Italian-speaking therapists, with the popup closed and scroll position still zero. The article carousel moved without navigating away. Payload's first-account screen loaded successfully. A requested 390 × 844 viewport override still left the actual browser at 1280 × 720, so no fresh mobile or all-page pixel-diff pass is claimed.

`npm run build` first runs `verify:native`. This checks native route coverage, CMS/editorial/access policies and rejects legacy public router files, page-builder imports in active components, and raw HTML replay. A post-build guard rejects file traces containing environment secrets, Git internals or local databases; 17 final traces passed. Historical `verify:markup` fixtures are not the acceptance criterion for the native application. The source snapshot generator does not write the active App Router or native components; its output remains migration/reference data.

Article/news templates use semantic React rich text and a shared client carousel. Home sections use semantic React components; its video is opt-in so the 9.8 MB file is not requested on initial load. This is an intentional loading-policy change, not identical autoplay behavior. Home illustration positioning, mobile parity, and full-page pixel comparisons still need verification. Do not deploy this candidate as visually accepted.

### Remaining limitations

- Content is primarily a snapshot. Updating WordPress does not automatically update this project, and therapist detail snapshots need verification against the approved data source.
- Preview newsletter submissions are stored in SQLite. An email delivery or mailing-list provider is not connected or verified by this repository.
- The old custom-login prototype is not used. The local Payload integration still needs production storage, backups, staff accounts, approved content and deployment acceptance.
- Audit is intentionally blocked from indexing. `robots.txt` and page-level `noindex` also need an explicit, tested production configuration before a future launch; changing nginx alone would not make the site indexable.
- `/sitemap.xml` includes existing public routes and reviewed, published CMS routes. Drafts are excluded. It does not automatically discover new therapist API profiles.
- Emergency resources are withheld while `approvalStatus` is `pending`. Fatima must approve the complete replacement copy before launch; do not restore the erroneous WordPress SMS instruction or assume 24/7 availability. The ordinary footer contact number is +971 4 393 0096.
- Visual and functional parity across all routes and devices has not been established. See `AUDIT-BASELINE.md` and verification artifacts for context; historical captures are not proof of the current deployment.

## Checks

### Intentional QA and SEO differences — local only

Visual parity must not overwrite approved product corrections. `content/therapist-slugs.json` retains the 25 stable slugs recovered from project history, without importing historical ratings or biographies. Known ID links redirect permanently to the corresponding English/Arabic slug. Missing IDs redirect to the directory; unknown IDs and slugs return 404. New API entries need an approved slug and matching profile snapshots before becoming public profile links.

`lib/site-seo.mjs` normalizes canonical, sharing and language URLs, adds x-default, and supplies descriptions from the saved biography/article content where available. These excerpts are not a substitute for clinical/editorial review. Profiles use Person and ProfilePage schema without fabricated ratings, credentials or reviewers; the organization, home service and selected health-information articles have corresponding schema. Duplicate news/article content still requires the approved redirect matrix.

The final `apply-canonical-links.mjs` generation pass retains canonical links and semantic headings after snapshot replay. Card titles are subordinate to the page heading; responsive home headings and legal/directory/list titles retain their visual styling. Historical markup tests explicitly account for these intentional changes.

The generated sitemap currently includes 104 canonical public URLs, including 50 bilingual profiles. Its URLs point at the intended public domain, but the local preview remains noindex with robots disallow. Old sitemap paths redirect to the generated endpoint.

Run `node --test tools/verify/site-seo.test.mjs tools/verify/seo-headings.test.mjs tools/verify/profile-sitemap.test.mjs` and `node tools/verify/seo-http.mjs /absolute/output.json` against a running local production build. The HTTP runner rejects non-local hosts and checks pages sequentially in both device variants.

Security headers include SAMEORIGIN and restricted camera/microphone/geolocation permissions. Static WordPress/vendor assets cache for one day with stale revalidation; Next fingerprinted assets retain Next's policy. Enable `NAFSI_HTTPS_DEPLOYMENT=true` at build/runtime only on an approved HTTPS deployment to send host-only HSTS (no includeSubDomains/preload). Preview-password configuration is separate, as described above. Neither setting constitutes a deployment or modifies the existing audit host.

Still required: remaining CMS content types and production setup, the launch pages/cost guide and approved copy, the complete redirect matrix, genuine authors/reviewers and clinical sources, performance measurement/tuning, production newsletter integration, enabling preview authentication on the approved remote host, repository privacy/PR workflow and backend data corrections. No SEO ranking or Lighthouse 100 is guaranteed, and preview indexing must not be enabled to improve a score.

### Popup scroll preservation

The mirrored popup keyboard handler focuses controls and restores trigger focus with `preventScroll`, preserving the underlying page position without removing keyboard access. The source asset patch and generated script revision retain this fix after regeneration and avoid reusing an older cached script. Run `node --test tests/popup-focus.test.mjs tools/source/patch-legacy-assets.test.mjs` for the regression checks; browser checks must also verify opening/closing English and Arabic filters at both viewport sizes and a nonzero scroll position.

### Local parity observation — 2026-12-10

`source/parity-2026-12-10.json` records the current original site's desktop/mobile archive and Arabic article-list content, Arabic homepage FAQ, and independent card-order/content fingerprints. The final `apply-parity-snapshot.mjs` generation step reapplies these observations after the historical migration steps, retaining the editable article-list introduction. It does not fetch or publish anything.

Run `node --test tools/verify/current-parity.test.mjs` to compare complete rendered content against those source observations for both device variants and verify regeneration. Home/article card-order tests and recommendation tests cover the separately recorded current sequences. These dated fixtures are not a live feed or proof of complete visual/interaction parity; do not replace them from candidate output to make tests pass.

There is no `npm run verify` script in this checkout. Available checks include:

```sh
node --test tests/newsletter-flow.test.mjs
node --test lib/profile-metadata.test.mjs lib/profile-arabic-years.test.mjs
```

The project also contains browser and visual comparison tools under `tests/` and `tools/visual/`. Run public-site comparisons sequentially and respect the constraint of at most one request in flight. Never use real newsletter subscriptions as test data.

The live WordPress site, its database, Novomed, shared services, and DNS must remain unchanged when working on audit. Inspect the active audit release and back up its state before any preview deployment.
