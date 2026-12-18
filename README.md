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
