# Writing Lab modular architecture — V1.5.1 compatible candidate

## Ownership map
- src/site/app.js: entry point, state, routing, global event delegation, IndexedDB orchestration and explicit dependency adapters.
- src/features/: archive dashboard/statistics, essay import/review, notebook, spelling, settings/backup, resource library, knowledge workspace, version iteration and shared view helpers.
- src/actions/: feature-owned click command handlers (shell, archive, practice/review, iteration, notebook, knowledge/library). The shell's dispatch map routes actions.
- src/feature-manifest.json: precise function/action ownership and dependency map for focused maintenance.
- src/shared/ui.js: escape, formatting, array normalization and reusable button/heading/list/panel markup.
- Existing domain engines: core.js, knowledge.js, matching.js, iteration.js, notebook.js, resource-library.js, library-history.js, backup-parts.js, import-compat.js, spelling.js and pdf-parser.js remain authoritative. notebook-ui.js/css and prior preview assets stay intact.

Feature imports do not import app.js. A context adapter provides live access to the minimum declared dependencies; this deliberately preserves shared runtime state instead of introducing new copies. Core data APIs and storage contracts remain unchanged. Some shared orchestration and non-click event handlers still live in app.js; this is staged modularization, not a complete redesign.

## Tests
Run npm test; node tests/test-feature-contracts.mjs; node tests/test-ui.mjs; node tests/test-resource-library.mjs; node tests/test-library-release.mjs. CI builds exact Pages assets and runs existing library, legacy, notebook, import, revision and archive browser tests against the isolated project path. This candidate has local Node/VM results, but release remains gated on browser CI and real-device/user acceptance. Never run test fixtures on the live origin.

## Source and public-path mapping
Root application modules are grouped under `src/site/`; source import specifiers point to their actual dependencies. Feature and action modules remain in `src/features/` and `src/actions/`. Style sheets are under `styles/`, public prompts, schemas and examples under `resources/`, and original preview assets remain under `preview/`.

The static build maps the relocated source files back to their previous public URL names. It restores only the two relocated module specifiers to the original public form and stamps the same asset version as before. This preserves all browser routes, downloads, cache compatibility and local data contracts. Use `node scripts/build-pages.mjs dist`, `node scripts/verify-pages.mjs dist`, then `python3 -m http.server 8765 --directory dist`. Do not serve the source root.


## Resource Library 3.0 (2026-12-20)
- `src/shared/library-intent.js`: pure display projection, conservative bilingual separation, intact original text, per-sentence read-only preview, deterministic Chinese/English writing-intent lexicon and functional categorization. This is a rule-based local lookup, not an LLM or an inference of new source content. Ambiguous mixed text is retained rather than silently rewritten. In clearly marked legacy templates, P1–P4 inline layout markers are omitted from the presentation only; original text remains available.
- `src/site/resource-library.js`: retains exact query, strict explicit chart/paragraph/source scope, quality gates, data schema and storage contracts, adds known intent matching and ranking. Intent view and original taxonomy can be used independently.
- `src/features/resource-library.js`, `src/actions/knowledge-library.js`, `styles/style.css`: compact list, optional independent detail, functional sidebar, quick copy/save, responsive mobile detail; copy and sentence copy log the existing parent knowledge ID. No automatic migration, new ID, modification of essay originals/links, overwrite or publication of learning records. User can inspect historical mixed text without a reimport.
- Regression: `tests/test-resource-v3.mjs` and `tests/test-resource-v3-browser.mjs`, plus all existing unit/browser suites. Production publish remains gated by exact tested artifact and existing backup/revision gates.

### Resource-library navigation (4.1 UX)

The five entry points share the same corpus and saved/progress records. Each entry keeps its own search, chart/subtype, paragraph, category and selection state in session memory; an essay-scoped lookup has its own state and restores the normal library on exit. Batch selection does not survive entry switches. The expression sidebar counts unique matching entries in each of six groups; saved results always require the existing saved flag. No persistence schema or corpus content changes.

### First-use starter corpus

The bundled 333 original entries initialize only if the IndexedDB workspace record does not exist. The seeded workspace is saved with the existing revision guard before rendering. Existing workspace records (including deliberately empty and archived libraries) remain authoritative. Explicit clear retains the workspace record, preventing re-seeding on reload. No new datastore or marker is required.
