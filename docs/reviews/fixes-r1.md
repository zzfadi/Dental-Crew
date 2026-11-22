# Fixes for output review r1

| # | status | what |
|---|---|---|
| 1 | fixed | CONTRACT.md: `path` is relative to `test-data/`. |
| 2 | fixed | Contract `labels` is now `string` (manifest unchanged). |
| 3 | fixed | `annotation` added to the `type` enum. |
| 4 | fixed | manifest.json: `license` is an SPDX id; credit moved to new `author` field (4 entries). MANIFEST.md table shows `license, author`. Contract lists `author`. |
| 5 | fixed | smoke-test.md names Coronation Dental Specialty Group, links CC BY 3.0, says resized to 1280px. New `dental-crew/reports/fixtures/ATTRIBUTION.md`. |
| 6 | fixed | Stale "did not exist" line replaced. Fixture kept (smoke-result.json uses it); full-size copy noted. |
| 7 | fixed | MANIFEST.md: all JPEGs scanned, no metadata segments. Not checked: burned-in text, PNG/TIFF. |
| 8 | fixed | Size sentence and vague "listing script" text deleted (pixel sizes already listed below). |
| 9-13 | done earlier | SKILL.md, commit 2b2965a. The contract.md reference copy keeps the same output schema; input part is only in docs/CONTRACT.md. |
| 14 | fixed | `write` removed from dental-analyst.json tools. |
| 15 | skipped | app.json is owned by another worker. |
| 16 | fixed | README privacy line: images may leave the machine to the model provider; no real patient photos without consent/approval. |
| 17 | fixed | `.gitignore` adds `*.dcm`, `*.env`. README notes test-data keeps its own licenses. |

## Validation (python jsonschema, Draft 2020-12)
- 16 results (batch/*.json plus fixtures/smoke-result.json) vs the schema in docs/CONTRACT.md: 0 invalid.
- Same 16 vs the schema in references/contract.md: 0 invalid.
- manifest.json (27 entries) vs the input table (required fields, enum with `annotation`, `labels` string, optional `author`, no extra fields): valid. All 27 files exist.
- Not checked: input schema is built by hand from the table, not stored in the repo.
