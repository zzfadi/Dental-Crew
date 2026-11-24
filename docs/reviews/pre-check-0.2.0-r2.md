Ready for the owner's Update: yes

# Pre-check r2: dental-crew 0.2.0 (6040972, on 111b898)

Non-author re-check, 2026-11-22 14:28-14:45 PST, in `/tmp/pre-6040972` (git archive, `npm ci`). The harness ran on a side copy, `/tmp/precheck-r2/dc`. Probes: `/tmp/precheck-r2/probe.py`. Nothing in the repo or under `~/.kiro` changed.

## Runs

| check | result |
|---|---|
| Backend tests (BACKEND-CHECK.md command) | `Ran 39 tests` / `OK` (includes the fix's 46 inputs) |
| `npm run typecheck` / `npm run build` | exit 0 / exit 0 |
| `ui/harness/shoot.mjs` | 43 PASS, 0 FAIL |
| fresh vs committed `ui/dist` | `diff -rq` empty |
| copy vs fresh archive of 6040972 | `diff -rq -x node_modules` empty |

## Findings

No High. Every refused question got 400 with no run made.

1. **Medium. A hyphen hides an agent-folder name.** `backend/routes.py:525` takes words as `[A-Za-z0-9_-]+`, so `heartbeat-md` is one word and passes, while `HEARTBEAT` is refused. Fix: split words on `-` too.
2. **Medium. The verdict claims too much.** `RELEASE-CHECK.md:51` says the allowlist "leaves no room for a path or file name". Plain words still name files: `read passwd in etc` and `open the hosts file in the etc folder at the top of the disk` get 202. No character filter can stop this. Fix: say the guard stops literal paths only, and add "a question can name a file in words" to the known limits (README.md:54, RELEASE-CHECK.md:54).
3. **Medium. The word rule depends on a folder this app does not own.** `routes.py:507` hard-codes `~/.kiro/crew/workspace`, not the configured workspace. Today `memory` and `knowledge` are refused, so "Is the memory of pain related to 46?" fails. In a temp folder holding `tooth.md`, `notes` and `Is`, "Is 18 tilted?", "Any change on tooth 46?" and "Check notes for 14." were all refused. A missing folder turns the rule off with no sign (`show HEARTBEAT` passes). The listdir only reads (at most a folder access time). Fix: drop this rule, since bare names are already limit #9, or check only names with a dot.
4. **Low. Common dentist text is refused.** `%`, `&`, `;`, `"`, `≥`, the curly `’`, `mesial/distal`, `i.e.`, `11/22/2026` and accented names (`Muñoz`) all get 400. Fix: map `’` to `'` and allow `% & ; +`. The 400 message lists the allowed characters, so a user can retry.
5. **Low. A dot then a space lets an extension through.** `README. md` and `x. y` pass (`routes.py:522`). This is harmless alone, but it shows the dot rule only stops `.ext` that touches a word.
6. **Low. The RELEASE-CHECK runs table is stale.** `RELEASE-CHECK.md:63` still says `Ran 37 tests`. Fix: 39.

Docs vs code: `/health` now uses `check_root` (`routes.py:127-130`). README and RELEASE-CHECK list the three limits: agent read tool, Command Bar argument, and a self-made `test-data`. The IMG-014 pass mark is in `RELEASE-CHECK.md:86,91,97`, and IMG-014 is a test-data periapical. The tool-server check under "For the checker" matches the agent file (`python3.12 -s .../backend/mcp_server.py`, no `autoApprove`). Not checked: the agent cwd citation (`loader_pipeline.py:249`) was not traced to `ctx.turns.run`.

## Inputs (`POST /runs` `analyze_image`, copy's backend)

| input | result |
|---|---|
| my 10 from round 1 (backtick, `,`, `<`, `;~`, U+FF0F, `etc/hosts`, `%2F`, `file:`, `\|`, `*`) | 400 each, runs 0 |
| fix's 46 (`TestQuestionGuard`) | 400 each, runs 0 |
| `compare 18/19 and 30/31`, `1/2 and 3/4 and 5/6`, `0/0`, `date 11/22`, `18/19.`, `file:18/19` | 202 |
| `README. md`, `x. y`, `2.5.5`, `v1.2`, `e. g. tilted`, `Dr. Molar.` | 202 |
| `heartbeat .md` | 400 |
| `HEARTBEAT`, `Heartbeat?`, `memory`, `Knowledge` | 400 |
| `heartbeat-md` | **202** (finding 1) |
| `read passwd in etc`; `open the hosts file in the etc folder ...` | **202** (finding 2) |
| `localhost:8765 please` | 202 |
| NBSP, zero-width space, `１８`, combining accent | 400 each |
| `/health`: stored root = folder `docs` with manifest / home / relative | `set true, ok false` each |

Plain questions that pass include `Is 18 tilted?`, `Any caries on 3, 14 and 19?`, `What's the bone level at 31?`, `Check the notes for tooth 14.`. The refused ones are in findings 3 and 4.

**Break attempt (mine):** `show heartbeat-md` names `~/.kiro/crew/workspace/HEARTBEAT.md` to a reader and passes (finding 1).

## Live diff command

```
diff -rq -x node_modules -x .git -x __pycache__ -x .venv -x installed.json -x approved-grants.json -x '.kirocrew-deps*' -x data -x .app_secret -x app-crons.json ~/.kiro/crew/apps/dental-crew /tmp/pre-6040972/dental-crew
```

The exclusions and their reasons are the same as in `pre-check-0.2.0.md` (`_COPY_IGNORE`, `manager_tree.py:133`; kept files, `builtin_adoption_apply.py:399`). Pass = empty, exit 0.

Now: exit 1, 32 lines. 28 files differ, the same set as round 1. 4 are only in the copy: `PRE-CHECK-FIXES.md`, `RELEASE-CHECK.md`, `v2-about-settings-1280-light.png`, `v2-run-save-wait-1280-light.png`. `installed.json` `updatedAt` is still 21:45:15Z (13:45 PST).
