# Knowledge System 4.0 — Release checklist

- [ ] Confirm scoped library purge control in Settings.
- [ ] Run unit, feature-contract, import-compatibility, library, notebook and archive tests.
- [ ] Run isolated Chromium tests with synthetic IndexedDB data.
- [ ] Verify purge removes legacy library arrays and leaves essays, notes, spelling records, settings, revisions and essay assets unchanged.
- [ ] Verify empty-state and reload persistence.
- [ ] Verify existing backup and restore after purge.
- [ ] Implement Corpus-2 to Knowledge-4 adapter before importing 4.0 records.
- [ ] Verify every 4.0 dimension is searchable/filterable and round-trips without loss.
- [ ] Build exact GitHub Pages artifact and run public-path verification.
- [ ] Check Actions and deployment status.
- [ ] Perform real-device Safari/Chrome acceptance.

Do not merge or publish while required checks are failing or unavailable. Browser-local deletion is completed only when the user executes the explicit purge control on the intended browser profile and the app confirms the persisted write.
