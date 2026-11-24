Ready for the owner's Update: yes

# Pre-check: dental-crew 0.3.0 (main 901dc73)

Non-author check, 2026-11-23 16:49-17:10 PST, in `/tmp/pre-901dc73` (git archive). Harness: `/tmp/pre-901dc73-h`. Probes: `/tmp/pre-901dc73-mig/probe.py`. Nothing else written.

**The Update already happened.** `installed.json`: version 0.3.0, `updatedAt` 2026-11-24T00:55:40Z (16:55 PST), after this check started. The gateway ran the migration at 16:55:50. "yes" means the installed build equals this copy and the migration was right. Step 2 used copies of the app's backup `data/backups/pre-migrate-b27ab91721dd/` (the pre-Update kv).

## Runs

| check | result |
|---|---|
| Backend tests (gateway python) | `Ran 48 tests` / `FAILED (errors=1)`: finding 1 |
| typecheck / build | exit 0 / exit 0 |
| fresh vs committed `ui/dist` | `diff -rq` empty |
| `ui/harness/shoot.mjs` | 43 PASS, 0 FAIL |
| `ui/harness/live.mjs` | 11 PASS, 0 FAIL |
| migration, backup copy, 2 starts (`on_startup`) | run 1 writes `patients.json`, `migrations.json` only; run 2 writes nothing |
| same plus a fake succeeded run | same; `runs.json` byte-identical |
| backups made | 1 (`pre-migrate-b27ab91721dd`), equal to the pre kv |
| added | P-012 (9 images) + 100 images on old patients = 109; 0 dup ids/paths; old patients identical |
| my migrated vs installed `patients.json` | equal |
| installed kv vs its backup | same except `patients.json`, `migrations.json` , `runs.json` (live run 16:57), `context.json` |
| kit: 10 images in REVIEW-KIT.md vs 6040972 | id, patient, path, result_path identical |
| chart images with a manifest entry | 123/123, `Credit` + `source` link (`screens-clinical.tsx:210`) |
| test-data files added after 8b9145d | none |
| FACT-LABEL vs manifest | 216 entries, 146 images, 52 annotations, 18 synthetic: doc:32, bundle, manifest agree |
| `check_root` on owner's test-data | 0.2.0: 216 entries; 0.3.0: 216 entries |
| live diff (below) now | empty, exit 0 |

## Findings

1. **Medium. A kit test fails outside git.** `backend/tests/test_backend.py:858` runs `git show 232dbdd:...`. Outside a git tree it raises `CalledProcessError`. Fix: freeze the 10 kit records in a fixture.
2. **Medium. The owner's first live run failed.** `R-4af0e5709400` (IMG-014, 16:57, on 0.3.0): `no_output`. Its reply says the save was rejected, the `dental-image-analysis` skill "isn't available", and `docs/CONTRACT.md` is missing. The skill is installed, but `~/.kiro/agents/dental-crew--dental-analyst.json` lists no skill. Fix: find how skills reach the agent before the 5 AI buttons are judged.
3. **Medium. "Old runs are kept" tests nothing.** The pre-Update `runs.json` was `{}`. Fix: say so; the fake-run probe is the only proof.
4. **Low. Runs carry no build version.** Run keys have no version (`backend/engine.py`). Fix: judge a run by `created_at` vs `updatedAt` 00:55:40Z; every run so far is on 0.3.0.
5. **Low. 3 chart photos credit "Author not given".** `commons_gingivitis*.jpg` are CC0 with no `author` (`ui/src/shared.tsx:91`). CC0 needs no credit. Fix: none, or show "Public domain (CC0)".
6. **Low. 22 manifest images are on no chart.** D-WIRE.md gives reasons for 16 black-cutout photos and `commons_panoramicrxhoriz.jpg`. The 5 age films `age_10_2`, `age_13_18`, `age_17_2`, `age_18_22`, `age_19_2` get none. Fix: one line in D-WIRE.md.
7. **Low. `migrate_additive` adds only patients.** `backend/store.py:224` never adds appointments, plans or messages. None is new today. Fix: a comment.
8. **Medium. Attach takes a file with no manifest entry, so no credit.** `backend/routes.py:370` gave 201 for a real `.jpg` not in the manifest; the chart shows no credit. Fix: refuse attach unless `check_root` lists the path.
9. **Low. Migration checks paths per patient only.** `backend/store.py:245-250`: a new patient, or a new image whose file is on another patient, is added again. Fixture today: 0 dups. Fix: check against all stored paths.
10. **Low. A file at the backup path skips the backup.** `backend/store.py:269` trusts `exists()`. Fix: require a folder with `patients.json`.
11. **Low. A deeply nested manifest gives 500.** `backend/core.py:205` misses `RecursionError` (GET /credits, PUT /settings). Fix: catch it.

## Break try (fresh subagent, diff and code only)

| input | result |
|---|---|
| migration: path already on another patient; file at backup slot | got through (9, 10) |
| migration: `./` or un-prefixed path, null images, list `migrations` | refused or degrades; start finishes |
| `source_url` `javascript:`, `data:`, `HTTPS://`, newline; license `__proto__` | no link, 200 |
| 100000 nested `[` manifest | 500 (11) |
| attach file not in manifest | 201, no credit (8) |
| `..`, absolute, symlink, `../test-data-evil`, `%2e%2e`, `\`, U+2215 | 400 or 404 |
| tags: trailing `\n`, ZWSP, `p-001`, `P-999`; two tags | no patient; last tag wins |

Mine: 2 kv copies, 2 starts each. No try read a file outside test-data.

## Live diff command

```
diff -rq -x node_modules -x .git -x __pycache__ -x .venv -x installed.json -x approved-grants.json -x '.kirocrew-deps*' -x data -x .app_secret -x app-crons.json ~/.kiro/crew/apps/dental-crew /tmp/pre-901dc73/dental-crew
```

Exclusions as in pre-check-0.2.0.md. Now: 0 lines, exit 0, since 0.3.0 is installed.

## Plan flaws

1. **The Update came before the pre-check.** The gate did not gate. Fix: use this file as the install check's build half.
2. **The install check can mostly be done from here.** Diff empty, `installed.json` 0.3.0, one backup, P-012 in kv: all read above. Left: P-012 and new images on screen, and finding 2. Fix: fold those into the live run.
3. **Owner step missing: approve the save.** Fix: tell the owner to approve `save_analysis` within 3 minutes for each button.
4. **A second gateway restart is untested live.** Fix: re-read `migrations.json` (1 key) and `backups/` (1 folder) again after any restart.

Not checked: P-012 and About -> Credits on the owner's screen; why the agent missed the skill.
