# IELTS Writing Lab V1.2

A free, local-first IELTS Academic Writing Task 1 review workspace.

## Use
Open [Writing Lab](https://wrrrrr030-hub.github.io/ielts-writing-lab/). Import a JSON review conforming to `schema.json`, or a ZIP with `review.json` and a PNG/JPEG/WebP question image. Alternatively enter your own essay and target 6.5 and 7.0 versions manually. Use `AI-prompt.txt` with an external AI service for image analysis, estimated scores and revisions.

Compare versions, select a passage to add a personal highlight/note, review knowledge notes and plan your next independent essay. The default site is static and does not call AI services or require credentials. All study data is in the current browser's IndexedDB. Back up ZIP files regularly; clearing browser storage, using private browsing or changing devices may lose access to records. Backups contain personal writing and are not encrypted.

## Development
Serve this directory over HTTP localhost or HTTPS. The production site deploys from the root of `main` using GitHub Pages. No build step or runtime dependencies.

Synthetic sample: `demo-review.json`. To regenerate the sample ZIP and validate its schema, install Python Pillow and jsonschema, run `python test_fixture.py`, then run `npm test` (Node 22+ recommended). Tests cover schema and semantic validation, three-way pairwise comparison and ZIP round trips.

## Current scope
Initial V1.2 implementation. Word-level comparison is implemented; advanced historical version browsing, manual re-anchoring, cross-source candidate deduplication and longitudinal analytics remain follow-up work. No cloud sync. AI bands are estimates, not official IELTS results.

## V1.4.0 RC1 — candidate, not production
- Additive IndexedDB workspace fields: resources, knowledge, knowledgeLinks. Existing database/store/version unchanged; no original text or IDs migrated.
- New optional review fields: essay.practice_type, question.forms diagram, corpus_matches; schema_version stays 1.2. Corpus JSON is separate (corpus-schema.json, corpus-prompt.txt).
- PDF files stored locally, downloaded for viewing; external AI structures content. Candidate matching is rule-based, not semantic verification. Corpus matches require existing knowledge IDs and exact original anchors; overlapping edits rejected. Adopted text is a separate draft.
- Candidate test commands: npm test; node test-ui.mjs. The UI test uses a DOM stub, not a browser.
- Production release gate still requires actual browser layout, IndexedDB backup/restore and interactive regression tests. Not all frozen requirements are implemented (including full synchronized scroll, persistent resume position, linked independent rewrites, richer recall filters, source page preview and detailed score evidence jumps). Do not merge into main until verified.
- Existing full backup limits: 50 MB and 200 ZIP entries; PDF increases size. Back up before testing. Use an isolated browser profile. Existing production main remains unchanged.

## V1.4.0 RC2 — candidate (not deployed)
This candidate extends RC1 without changing the IndexedDB name, store, database version,
existing essay IDs, immutable originals or JSON schema version.
- Desktop comparison: optional proportional scroll synchronization and per-version-pair reading progress.
  Narrow layouts keep natural page scrolling. No semantic alignment of paragraphs is implied.
- Linked same-topic rewrites create new unscored independent records with copied question assets;
  review summary supports comparing the actual originals side by side.
- Score evidence and corpus evidence jump only to uniquely/exactly verified quotes.
- Source PDF preview opens the local PDF at its associated page using the browser's native viewer.
  Download remains available when the browser does not support inline PDF viewing.
- Library adds contextual return, form/logic/paragraph/kind/saved filters, 40-item pages, filtered export
  and exact filename association when PDF is imported after JSON. Ambiguous filenames are not linked.
- Review filter separates library recall and essay-note types. Imported thought text is escaped.
- Corpus adoption and undo validate against immutable originals and save before updating the view.
- The previously prepared personal corpus must be imported by its owner through the local library;
  no private PDFs or corpus entries are included in this repository.

### Test and release gate
Run `npm test` and `node test-ui.mjs` (DOM stub). For actual browser checks,
serve locally (`python -m http.server 8765`), install Playwright for development
(`npm install --no-save playwright`, `npx playwright install chromium`),
and run `node test-browser.mjs`. This uses an isolated browser and a synthetic legacy workspace.
The real Chromium test is **not yet executed** in the development environment: no Chromium binary
is installed. Native PDF viewing, long-text synchronized scrolling, replace/restore with actual
images/PDF, desktop/narrow visual checks and the owner's existing-data compatibility still need
browser verification. Do not merge to `main` or deploy to production until release gates are met.
Before release, export a full local backup. A rollback is reverting the production merge/commit;
do not clear browser storage. New additive fields remain in IndexedDB and should be backed up.

## V1.4.0 RC3 — candidate visual and regression refinement
- Restrained green surfaces, consistent rounded cards, keyboard focus states, mobile navigation and PDF dialog readability.
- Candidate-only GitHub Actions workflow runs unit tests and real Chromium with isolated synthetic IndexedDB records, including an imported PDF stub and ZIP merge. Desktop and mobile screenshots are generated if the workflow reaches that stage.
- Local program-level verification with the owner's 50-page PDF and a regenerated private index passed exact PDF-byte round trip, duplicate import and legacy record preservation. The PDF/index are private and intentionally excluded from this repository.
- Browser workflow status must be checked before production release. This is not a claim that the owner's existing browser database has been inspected or that the production deployment is complete.

## Resource Library 2.0 RC1 — development candidate
This branch keeps the root app's 7 navigation modules and the existing IndexedDB name, store, and essay/review IDs. It is **not production-ready** without Chromium/backup migration checks.
- Resource Library includes chart guides, corpus search, data-feature cards, saved expressions, and a separate pending-review view. Strict dimensions do not treat unclassified material as generally applicable.
- Corpus 2.0 import: download `corpus-schema-v2.json`, `taxonomy-v2.json`, and `corpus-prompt-v2.txt`. Corpus 1 is still supported. Review/import confirmation is required; suspicious mixed content is isolated for editing. Local PDF-only extraction via the existing vendored PDF.js is a heuristic candidate reader, not OCR or fully reliable table interpretation. Review before use.
- Exact identity replacement reuses IDs and soft-archives unmatched knowledge. Export a full backup before replacing; backup remains limited to 50 MB / 200 ZIP entries. Revision guard protects concurrent writes among new clients; close legacy tabs before using this candidate.
- No private user PDF or corpus is committed. Personal data stays local, and external AI processing is optional.
- Run `npm test`, `node test-ui.mjs`, `node test-resource-library.mjs`. For isolated real Chromium, use `node test-resource-browser.mjs` while serving the root on localhost:8765 (Playwright Chromium installed). The branch CI is the release-candidate browser check. Existing legacy replacement tests assume an older native-confirm UI and need updating for this new review workflow before merge.
- Remaining work: complete page/group-aware PDF parsing and review UX, full template/essay group presentation and validation of relationship graph, source-level batch rollback, improved semantic and paragraph matching, full application-to-draft activity events, backup split and cross-version validation, accessibility / dark mode regression and the full legacy browser suite. Do not merge to main until release gates pass.

## Resource Library 2.0 RC2 — release-candidate hardening
- Paged import preview with per-entry approve/exclude choices; PDF-only remains quarantined. Corpus-2 PDF attachments are checked using actual PDF.js page count plus the source SHA-256.
- Template/essay groups and source excerpts appear in knowledge detail; generate and copy events, explicit application to a user's selected essay's **personal planning draft** (never to the original) are recorded locally.
- Batch journal records changed knowledge and resource states, newly created groups and relations. Rollback is most-recent-first, refuses edited content, archives new knowledge and retains PDFs/links/review records. Old batches without a journal cannot be automatically rolled back.
- Full legacy ZIP format retained for small backups. Large workspaces export multiple ZIPs with a common batch ID, catalog, entry sizes and SHA-256; select all parts to restore. Missing/mixed parts and invalid references reject the restore.
- Test: `node test-library-release.mjs` covers rollback conflicts and immutable records, multi-part backup and missing-part rejection. CI runs both the new and historical browser suites. The release gate is not met until CI and visual/data quality checks have passed.
- Full 50-page personal corpus is provided separately, not committed. It is a structured candidate pack, not an officially verified IELTS corpus. OCR, automatic semantic judgment, and guaranteed mathematical correctness are not claimed.

## GitHub Pages — validated static deployment

The `Writing Lab CI and Pages release` workflow builds one allowlisted static artifact for each
pull request to main and push to main, then tests that exact artifact under
`/ielts-writing-lab/` on loopback. Unit tests, two independent browser suites, a legacy
preview smoke test, source checksums and stale-tab rejection must pass. Screenshots and
individual test/HTTP logs are retained for seven days. Playwright is pinned for repeatable CI;
it is **not** included in the website. PR checks cancel superseded runs.

### Manual production release (no change of domain or IndexedDB storage)

1. Confirm all product acceptance checks (including the human-reviewed corpus, accessibility
   and offline requirements) and export a complete backup from the current production website.
   Close other old-version tabs before upgrading. The site does not upload your backup or
   change the IndexedDB database name.
2. Merge only a fully accepted candidate to `main`. In the repository's **Settings → Pages →
   Build and deployment → Source**, select **GitHub Actions** when ready to move off branch
   publishing. This is a one-time repository setting; the workflow does not modify it.
3. In **Actions → Writing Lab CI and Pages release → Run workflow**, select **main** and enable
   `publish`. The explicit manual release flag is required; ordinary pushes/PRs never publish
   via this workflow. Do not enable it for a branch that has not been accepted.
4. The publish job waits for both browser suites, verifies the exact artifact checksums and SHA,
   rejects a moved main, uses the `github-pages` environment, and verifies the public site's
   release manifest after publishing. If available in repository settings, require review for that
   environment and require the build and both browser checks before merge.
5. Keep the same Pages URL (including project path); IndexedDB belongs to the browser origin,
   not to the Git repository. Changing host/subdomain would require a backup and restore.
   If a release needs to be rolled back, revert the release commit on main, rerun the workflow
   with publish enabled after verification, then reload the original site URL. **Do not**
   clear site data. Code rollback does not undo local data changes; restore an intact backup
   only when needed.

### Local package check

```sh
npm test
node scripts/build-pages.mjs dist
node scripts/verify-pages.mjs dist
```

Use a fresh output directory. The package keeps the existing preview/v2 public route and
bundled PDF.js worker and license, adds a versioned asset URL for each release, and excludes
repository metadata, private learning materials, scripts, workflow files, tests and dependencies.
`release.json` identifies the Git commit, immutable asset version and file SHA-256 checksums.

### V1.5.1 · Knowledge Notebook UI & Interaction Refinement

- Notebook-only three-column workspace: writing-purpose navigation, compact selectable list, persistent detail pane; desktop independent scrolling, narrow-screen list/detail navigation.
- Live search includes existing source titles; filters and batch controls are collapsed by default. All five stored mastery levels and original note categories remain unchanged.
- New presentation files `notebook-ui.js` and `notebook-ui.css`; existing `notebook.js`, IndexedDB, schemas and backup format unchanged. No new runtime dependencies or external requests.
- Local light/dark toggle defaults to the resource-library theme; changes are session-only and do not affect other modules.
- Browser regression uses synthetic local fixtures only; screenshots are test artifacts, never real learning records.

### V1.5.0 · Knowledge notebook UX (on Resource Library RC2)
- Compact, mixed-source list with writing-purpose and mastery filters, across-page selection and explicit batch organization.
- Existing annotation categories, anchors, knowledge references and source records remain unchanged. Optional `purpose` is saved on an annotation or collection link; old records remain unclassified until confirmed.
- Local deterministic classification suggestions are conservative; duplicate flags compare normalized expressions without merging/deleting provenance. Mastery is self-reported and updates due dates; no external AI service.
- Hide definitions/conditions for recall; reveal individually or switch back to normal reading. Review center can filter by writing purpose and accept a specific notebook item.
