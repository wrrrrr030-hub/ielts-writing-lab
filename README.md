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


## V2.0.0 RC1 — development candidate (not approved for production)
Incremental continuation of V1.4.0 RC1, keeping the same IndexedDB database/store and seven main navigation destinations. Only additive knowledge metadata, AI requests, and learning events are introduced. No private PDFs, real essays, or corpus bundles are committed. The original essay is immutable.

Implemented: staged PDF and corpus JSON import (both orders), SHA-256 PDF deduplication, unique filename/source relinking, paged editable import preview, multi-dimensional filters, source PDF page links, deterministic local sentence/function ranking and suggested related knowledge, a 55/45 workbench, explicit independent-use events and rollback, four recall prompts, an external opt-in AI request/response protocol with exact anchors and number-change guard, additive ZIP backup merge, and theme toggle.

Local rules are not a semantic model. PDF files are stored locally as originals. Optional local PDF.js text extraction produces unconfirmed candidates; OCR and reliable table/paragraph classification still require external assistance. Use the corpus prompt for richer structured JSON. The code does not automatically assert omissions from unverified chart data, nor does it generate replacement phrases masquerading as personal knowledge. Corpus links by filename/page are traceability metadata, not proof the page text was correctly extracted.

### Requirement traceability / release gates
| Requirement | Implementation | Evidence / outstanding |
|---|---|---|
| FR-01 knowledge & import | knowledge.js, learning.js, app.js, corpus schema | test-learning.mjs; local PDF text candidate extraction; OCR and full bulk metadata editing pending |
| FR-02 workbench | rankKnowledge, sentenceAnchors, knowledgeWorkbench | local functional ranking, exact/word/function/paragraph heuristics; heuristic full-essay templates and verified numeric extrema/doubling opportunities; semantic and omission accuracy not certified |
| FR-03/04 linkage | linkKnowledge, knowledgeDialog, learningEvents | shared IDs, source and essay links; exact spelling-to-knowledge candidate links; broader error classification pending |
| FR-05/06 learning | knowledgeRecall, mastery, statsView | assisted vs independent event tests; full personalized scheduling/coverage metric pending |
| AI request/response | makeRequest, validateResponse, match-schema.json | unknown ID, stale anchors, number changes, repeated response rejected; no automatic outbound traffic |
| Migration & backup | normalizeWorkspace, mergeBackup, existing ZIP path | synthetic old record and PDF bytes test; real IndexedDB/browser regression required |
| UI | existing palette, new workbench, dark theme | DOM stub renders; real viewport, contrast, keyboard and performance gate not yet passed |
| DEV-01–12 | additive candidate, no main change | source audit; actual browser CI workflow configured but must succeed before release; user browser history never accessed |

Run `npm test` for Node + DOM-stub tests. `test-browser.mjs` is a separate actual-Chromium regression scheduled on the candidate branch; its result must be inspected, not assumed. Never merge to main on the basis of stubs alone. All fixtures in the workflow are synthetic. Existing backup limits remain 50 MB / 200 entries. Back up before upgrading; old production clients should be closed to avoid multi-tab writes.
