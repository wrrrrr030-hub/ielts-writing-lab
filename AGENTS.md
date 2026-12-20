# Working on Writing Lab

1. Read docs/ARCHITECTURE.md and src/feature-manifest.json to identify the owning feature, action and explicit context dependencies. Read only those files and the relevant tests first.
2. Keep V1.5.1 notebook and all public UI behavior compatible. No real learning records in tests/commits.
3. Keep IndexedDB name/store/key, revision handling, schema and import/backup contracts unchanged unless a separate approved migration plan exists.
4. Keep features independent of shell imports. Reuse src/shared/ui.js for common markup; never create circular dependencies.
5. Update the manifest, build asset list and feature tests when moving/adding a module. Run npm test, node tests/test-feature-contracts.mjs, node tests/test-ui.mjs, resource-library tests and the CI browser suites.
6. Use a draft branch/PR. Never publish or merge a change that fails checks or has not passed the manual data-safety gate. Avoid changing runtime URLs or deploying personal data.

Source assets now live in src/site/, styles/ and resources/. Always build with scripts/build-pages.mjs before serving. Preserve the existing public path mapping in the build, and validate the exact artifact with scripts/verify-pages.mjs. Do not serve repository root or move public URLs.
