Ready: no

# Pre-check: dental-crew 0.3.3 (main 4c2f3c7)

Non-author check, 2026-11-23 20:34-21:00 PST, read-only. Copy: `/tmp/pre-4c2f3c7` (git archive, full repo, no `.git`). Probes: `/tmp/pre-4c2f3c7-{h,save,mig}`, `/tmp/pre-9529af4-route/route_check.py`. Gateway python, `PYTHONDONTWRITEBYTECODE=1`. `K` = `.../site-packages/kiro_crew`.

## Findings

1. **High. The image read never saw the image, and 0.3.3 would now save it.** In R-14ea699279ce (transcript `~/.kiro/sessions/b0182a4fd415d061/sess_9d143947-.../messages.jsonl`) the agent read SKILL.md and contract.md, then `read_file "test-data/xray/periapical/commons_xray_dental_calculus.jpg"`, a relative path. It got `ENOENT` (cwd `~/workplace/kirocrew-workspace/dental-crew-R-14ea699279ce/`) and never retried. It still wrote 4 findings, 3 at `medium` ("Possible subgingival calculus..."), which match the file name. SKILL.md:13 says "If you cannot see image content, stop... Do not invent findings." 0.3.2 refused that save only by chance. My replay shows 0.3.3 now stores it. The prompt invites the mistake: it gives the absolute path on `Image (xray):` and the relative one in `Write the result JSON for image_path "test-data/..."` (`backend/prompts.py:56,62`). Fix: say "Open the Image path above, the full path, with the read tool before anything else; if it fails, save nothing and reply why", and label the relative one "the image_path value to write". The live judge must check for a successful image read in each run's transcript.
2. **Low. A result sent as a JSON string is still refused.** The live third try sent `result` as a string, and got `$: expected object` (`backend/checks.py:191`). Fix: none needed; the first two tries were objects.
3. **Low, carried.** `skills/halloween-content/SKILL.md:20` still names `dental-crew/reports/`. `~` in `agents/dental-analyst.json` ignores `KIROCREW_HOME`.

## Ran

| check | output |
|---|---|
| Update route pre-copy checks, copy (`route_check.py`) | `_validate_source_path` `[]`; name, path safety, admission, market, repo trust, sessionApproval: pass; data-dir checks clean; grants snapshot not readable in sandbox (as 0.3.2) |
| `app.json` / `mcp_server.py:23` | 0.3.3 / 0.3.3 |
| repo tree vs archive (`diff -rq`, minus `node_modules`, `__pycache__`) | equal |
| backend tests, no `.git` | `Ran 57 tests` / `OK` |
| typecheck / build / `ui/dist` | exit 0 / exit 0 / byte-equal |
| `shoot.mjs` / `live.mjs` | 43 PASS / 11 PASS, 0 FAIL |
| stdio replay into `/tmp/pre-4c2f3c7-save/dc/backend/mcp_server.py`, R-14ea699279ce's real `result` | `notes_considered` absent: `ok`, 4 findings. Also `follow_ups`, `tooth`, null `tooth_universal` dropped: `ok`. No `disclaimer`: `missing disclaimer`. `confidence: certain`: refused. `notes_considered: "none"`: `expected array`. String result: `expected object` |
| 5a turn budget | `backend/engine.py:19` `TURN_TIMEOUT = 600`, `:22` `OUTER_TIMEOUT` = 720, `:157` `timeout_secs=TURN_TIMEOUT` |
| 5b Crew caps | `K/apps/agent_turn_sdk.py:371-383` uses `timeout_secs` as given, no clamp. `config.json` `chat_turn_timeout_secs` 14400, `session_start_timeout_secs` 90 (outside the turn). Background approval limit 180 s: `K/dashboard/state_parts/dashboard_state.py:1056`, and both live runs (04:17:54 -> 04:20:54) |
| 5c read-not-load | `backend/prompts.py:32` adds the line after each Skill file line (image read, claim, Halloween only); `agents/dental-analyst.json:4` has the rule; no other prompt names `load_resource` (grep) |
| 5d R-14ea699279ce approvals | 3 Read File: `auto_approved`, no person. 3 `save_analysis` asks (`not_auto_approved` 04:05:19, :35, :53), each answered about 9 s later. No skill-load ask |
| 5d R-0a3fa8d2ec48 approvals | `Load skill: claim-packet` asked 04:17:54, `rejected` 04:20:54 (180 s, nobody). 4 Read File `auto_approved`. `save_claim_packet` asked 04:21:22, `rejected` 04:22:56 at the 300 s turn end |
| 6 diff scope (non-report files) | `agents/dental-analyst.json`, `app.json`, `backend/checks.py`, `engine.py`, `mcp_server.py`, `prompts.py`, tests. Image read: save fix + prompt line. Claim, Halloween: prompt line. Chart note, post-op: only the agent prompt and the 600 s budget. Fixtures and `ui/` unchanged |
| 7 data replay, copy of installed `data/`, 0.3.3 `on_startup` x2 | 0 writes, 0 kv files changed; 12 patients, 123 images; backups 1; migrations 1; 5 runs kept |

Expected owner approvals per button on 0.3.3: 1 each (the save), if the agent reads rather than loads the skill and saves on the first try. Each retried save asks again (R-14ea699279ce asked 3 times). A `load_resource` skill load still asks 1 more and fits in 600 s.

## Plan flaws

1. **Finding 1 first.** Otherwise the image read and the second IMG-014 read can "succeed" with made-up findings, and the judge counts them.
2. **The judge needs the transcript, not only `runs.json`.** `succeeded` does not show the image was read. Find each run's session by its "Run id:" title.
3. **Each save retry is another bell prompt.** Tell the owner to expect one or more per button.
4. **The Update copies the repo tree.** It equals 4c2f3c7 today; edits before the Update ship too.
5. **Button order** (unchanged): CL-001 packet (reject old, then Draft) → M-006 post-op → Halloween P-002 → IMG-014 read → Cora Calculus chart note → IMG-014 read again.

## Skipped

No break-try sub-agent (memory pressure; the author's ran). No live run. Gateway steps after the copy (register, backend start) cannot run read-only.
