Ready: yes

# Pre-check r2: dental-crew 0.3.3 (main b54ce7d, image read fix)

Non-author check, 2026-11-23 21:01-21:25 PST, read-only. Copy: `/tmp/pre-b54ce7d` (git archive, no `.git`). Probes: `/tmp/pre-b54ce7d-{h,save,prompts,mig}`. Gateway python, `PYTHONDONTWRITEBYTECODE=1`. `K` = `.../site-packages/kiro_crew`. Installed: 0.3.2, updatedAt 2026-11-24T04:03:49Z.

## Correction to pre-check-0.3.3 #1

The image was attached, so my "never saw the image" was wrong. In the R-14ea699279ce transcript (`~/.kiro/sessions/b0182a4fd415d061/sess_9d143947-.../messages.jsonl` line 2) the host turned the full path into `Image (xray): [image: commons_xray_dental_calculus.jpg]` with `images: [1 x image/jpeg]`. Only the relative open failed. The real fault, a prompt asking for an open that must fail, with no rule for a failure, is what b54ce7d fixes.

## Findings

No High.

1. **Medium. The host removes the full path the rule points to.** `K/acp/prompt_blocks.py:247` (`build_prompt_blocks`) replaces each readable image path with `[image: <name>]` and attaches the bytes (`:527`). On the new prompts, `Image (xray) (open): <path>` becomes `Image (xray) (open): [image: commons_xray_dental_calculus.jpg]`, and Halloween gets 2 images. `SEE_RULE` ("by its full path: an image may also be attached", `backend/prompts.py:45-47`) still covers it, but the image's path is gone from the text, so the agent cannot open it by path. Fix: none needed now. If agents try to open `[image: ...]`, say "an attached image counts as opened".
2. **Low. Large images are downscaled on attach.** Max edge 2000 px (`K/imaging.py:42`), so IMG-001 (2843 px) reaches the model at 2000 px. The "<800 px, all low" rule (SKILL.md step 4) is unaffected. The "pixel size you see" differs from the file.
3. **Low. Save retries can outrun 600 s.** Each refused save asks again in the bell, up to 180 s each (R-14ea699279ce asked 3 times). Three slow answers plus work exceed 600 s (`backend/engine.py:19`).
4. **Low. Test temp folders live under `~/.kiro`.** `TMPDIR` is `~/.kiro/crew/scratch/f7716c6f` in this sandbox, so `tempfile.mkdtemp` in the tests and probes wrote there, and teardown removed it. Fix: none (sandbox scratch).
5. **Low. The post-op prompt ends in "..".** The appointment note "Penicillin allergy." plus the line's own "." (`backend/prompts.py`, `draft_post_op`). Cosmetic.

## Ran

| check | output |
|---|---|
| Update route pre-copy checks on the copy (`/tmp/pre-9529af4-route/route_check.py`) | `_validate_source_path` `[]`; admission None; no sessionApproval widening; no data-dir obstruction; version 0.3.3 |
| repo `dental-crew/` vs archive (`diff -rq`, minus `node_modules`, `__pycache__`) | equal |
| backend tests, no `.git` | `Ran 60 tests` / `OK` |
| typecheck / build / `ui/dist` | exit 0 / exit 0 / byte-equal |
| `shoot.mjs` / `live.mjs` | 43 PASS / 11 PASS, 0 FAIL |
| save replay over stdio (R-14ea699279ce's real result) | no `notes_considered`: ok, 4 findings; also no `follow_ups`, `tooth`, null `tooth_universal`: ok. No disclaimer, `confidence: certain`, string `notes_considered`, string result: each `schema_invalid` |
| 8 prompts from the copy, run through `build_prompt_blocks` (`probe_r2.py`) | see below |
| data step: 0.3.3 `on_startup` x2 on a copy of installed `data/` | 0 writes; 12 patients, 123 images; backups 1; migrations 1; 5 runs kept. Fixtures unchanged vs 4c2f3c7 |

| prompt | (open) files, each once, real | other abs paths | relative paths labelled "value to copy" | save-nothing rule | host attaches |
|---|---|---|---|---|---|
| read panoramic IMG-001 | 5 (skill, FDI, contract, image, plan note) | 0 | yes | yes | 1 image |
| read periapical IMG-014 | 4 | 0 | yes | yes | 1 |
| read intraoral IMG-083 | 4 | 0 | yes | yes | 1 |
| read photo IMG-003 | 4 | 0 | yes | yes | 1 |
| chart note IMG-014 | 2 (contract, `current_result.json`) | 0 | none | yes | 0 |
| claim CL-001 | 4 (skill, contract, `accepted_result.json`, plan) | 0 | none | yes | 0 |
| post-op M-006 | 0 | 0 | none | none (no file) | 0 |
| Halloween P-002 | 4 (skill, style, photo, X-ray) | 0 | yes | yes | 2 |

**What the run judge should count as "the image was seen":** the run's first user message has `images` ≥ 1, with `[image: <file>]` on the `(open)` line for that file. Or a `read_file` of the full image path returns the image. A failed open followed by a save is a fail.

## Per button (order as planned)

Reads are `Read File auto_approved` with no person (R-14ea699279ce, R-0a3fa8d2ec48 events). Only saves, and any `load_resource` skill load, ask in the bell.

| # | button | reads asked | bell | fits 600 s |
|---|---|---|---|---|
| 1 | claim CL-001 | SKILL.md, contract, accepted_result, plan | 1 save | yes (≤180 s + work) |
| 2 | post-op M-006 | none | 1 save | yes |
| 3 | Halloween P-002 | SKILL.md, style.md; 2 images attached | 1 save | yes |
| 4 | IMG-014 read | SKILL.md, fdi.md, contract; image attached | 1 save | yes |
| 5 | chart note | contract, current_result | 1 save | yes |
| 6 | IMG-014 read again | as 4, in a new session (new key), so attached again | 1 save | yes |

## Plan flaws

1. **Judge from the transcript.** Count the attached image (above), the reads and the bell prompts. `runs.json` cannot show whether the image was seen.
2. **Expect more than one bell prompt per button** when a save is refused and retried (finding 3).
3. **The Update copies the repo tree.** It equals b54ce7d now; any edit before the Update ships too.
4. **0.3.2 and earlier runs stay** in `runs.json` (5 failed). Judge only runs created after the new `updatedAt`.

## Skipped

No subagent (memory). No live run. Post-copy Update steps (register, backend start) cannot run read-only.
