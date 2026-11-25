Ready for the owner's Sync: yes

# Diff re-check of 0.4 empty start (f7243d6..8f5da4a)

Non-author, 2026-11-24 18:27-18:40 PST. All runs are from my `git archive 8f5da4a` at `/tmp/pc04d-8f5da4a`. Scripts and logs are in `/tmp/pc04d-check/`. The real data folder was read only.

## Findings

High: none. Medium: none.

Low
1. Undo to 0.3.4 does not bring the old data back. 0.3.4 seeds its own 12 demo patients into an empty store (de4d2e0 `dental-crew/backend/hooks.py:22-29`). It has 0 runs, and the folder reads as unset. The 16 old runs and the drafts stay in `data/backups/pre-0.4-<time>/`. To restore them, move `kv`, `runs` and `inbox` back with the app off.
2. `build_seed` reads `practice.json` with no size cap (`dental-crew/backend/store.py:71-73`). It is owner only and inside the checked folder.
3. As the author notes: About still says "made-up dental practice", and FACT-LABEL cites the old `reports/batch` path.

## Counts

| Check | Result |
|---|---|
| Update check on 8f5da4a | `[]` / `[]` (0.4.0) |
| Same on 5346c2b | 4 / 4 `contributes.commands` errors |
| Backend tests | 70 ran, OK |
| Harness mock | 72 pass, 0 fail |
| Harness live | 22 pass, 0 fail |
| `ui/dist/index.mjs` against my rebuild | same bytes |

## First start (copy of the installed data, host `AppStorage`)

Code: `store.py:254-281`, called from `hooks.py:23-28`.
- `kv` (14 files), `runs` (53) and `inbox` (10) moved whole to `data/backups/pre-0.4-2026-11-24T18-35-43/` with the same counts. Its `runs.json` holds the 16 runs. The old `pre-migrate-…` backup stayed.
- `config.json` was made from the old `settings.json` (`store.py:300-315`) and stayed.
- After the start: 0 patients, 0 runs, 0 claims.
- A second start moved nothing.

## Load route (`routes.py:677-698`)

- The non-owner gets 403 `owner_only`.
- A folder of `/etc` gets 409 `test_data_root_unset` (`test_root()` runs `check_root`).
- The real folder gets 200: 12 patients, 123 images.
- A second load gets 409 `conflict` `has_patients`, checked under the store lock.
- Every file goes through `app_rel` (`store.py:44-49`), which needs a real path inside the folder.

## No fake practice

A grep of `dental-crew/` (tests and harness left out) found 0 hits for Cora Calculus, Pip Pumpkinseed, Ada Molar, Pumpkin Patch, Gus Gumline and P-006. There is no `fixtures/` or `reports/` folder. The only match is the schema name at `store.py:22`.

## Undo

Steps: `git switch --detach de4d2e0`, Sync, `git switch main`. I ran 0.3.4's code on copies that 0.4 had already started on:
- Empty copy: 0.3.4 starts with 12 demo patients and 0 runs, and the folder is unset.
- Copy with the test practice loaded: 0.3.4 keeps those 12 patients.
- In both cases the `pre-0.4-` backup is untouched.

Sync note: the installed `test_data_root` is the main checkout's `test-data/`. The test practice loads only once local `main` holds 8f5da4a.

## Not checked

- A real Sync, and `ctx.storage` at `<app>/data`.
- The "Load test practice" button in the host page.
- Live AI runs.
- A 0.3.4 run still live at the move (none on the copy).
