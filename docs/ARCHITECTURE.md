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
