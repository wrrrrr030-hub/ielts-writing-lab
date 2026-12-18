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
