Ready for the owner's Update: no

# Pre-check: dental-crew 0.2.0 (111b898, on 0070913)

Non-author check, 2026-11-22 14:07-14:20 PST, in `/tmp/pre-111b898` (git archive, `npm ci` in `ui/`). Nothing in the repo, `~/.kiro/crew/apps/dental-crew/` or `~/.kiro/agents/` changed. Probes: `/tmp/precheck-probe/probe.py`.

## Runs

| check | result |
|---|---|
| Backend tests (BACKEND-CHECK.md command) | `Ran 37 tests` / `OK` |
| `npm run typecheck` / `npm run build` | exit 0 / exit 0 |
| `ui/harness/shoot.mjs` | 43 PASS, 0 FAIL |
| `diff -rq` fresh vs committed `ui/dist` | empty (match) |

The harness writes into `reports/ui/`; that folder was restored from 111b898. The copy now equals a fresh archive (`diff -rq -x node_modules` empty).

## Findings

1. **High. The question guard still lets a file path into the prompt.** `backend/routes.py:517` refuses `/` or `~` only after a space, quote, `(`, `[`, `=` or `:`. 9 of 10 nearby inputs gave 202 with the path in `prompt.txt`. The agent's `read` has no path limit (r3 #9), so the release verdict "cannot be named" is false. Fix: refuse any `/`, `\`, `~`, `%2f`, U+FF0F, U+2215 in `question` (or allow only letters, digits, spaces, `.,?!'-#`); add these inputs to `TestQuestionGuard`.
2. **Low. Prompts name app files outside test-data by design.** `backend/prompts.py:66,75` name `data/runs/<id>/accepted_result.json` and `current_result.json`; seed and Halloween samples read `fixtures/` and `reports/` (`store.py:90,126`, `routes.py:857,860`). Fix: state the invariant as "test-data plus the app's own folder".
3. **Low. A dentist or office user can set a `test-data` folder they made.** A `/tmp/.../test-data` with a valid manifest gave 200. Symlinks out of it are still refused. Fix: pin one owner-set root, or name it in README's known limit.
4. **Low. `/health` checks the raw stored path.** `backend/routes.py:136` skips `check_root`, so a root that fails it but has a manifest shows `test_data_root_ok: true`. Fix: call `check_root` in a try.
5. **Low. Command Bar `dental-analyze` takes any path.** `app.json:54` puts `{argument}` in the prompt with only a prompt rule. Fix: name it in README's known limit.
6. **Low. The pass-mark image differs.** r3 #14 says IMG-001; `RELEASE-CHECK.md:79,84` say IMG-014. Fix: use one in both.
7. **Low. The owner checklist drops the tool-server check** (owner step 6). Fix: add it as checklist step 6.

Owner steps vs gateway: "Trust this app and update", "Paths it calls" and "has not reviewed this app's code" are in `static/dist/assets/first-load-shared-CUrTu998.js`; "Paths it calls" lists `permissions.api`. `~/.kiro/agents/dental-crew--dental-analyst.json` has `dental-crew:store` (`python3.12 -s .../backend/mcp_server.py`), no `autoApprove`. `PUT /settings` needs dentist or office (front desk 403), so step 4 before step 5 is right. No step is wrong or out of order.

## Nearby inputs (copy's backend)

| input | result |
|---|---|
| question with path after `` ` ``, `,`, `<`, `;~`, `\|`, `*`, U+FF0F, `%2F`, or bare `etc/hosts` | 202, path in prompt (each) |
| question `see file:/etc/hosts` | 400 `bad_request` |
| attach `test-data//etc/hosts.jpg`, `/private/etc/hosts.jpg`, `test-data/xray/./../../README.md.png`, `<abs test-data>/../README.jpg` | 400 `outside_test_data` (each) |
| attach `test-data/xray\..\..\x.jpg` | 404 `file_missing` |
| settings as front desk / office / dentist | 403 / 200 / 200 |
| settings to a made `/tmp/.../test-data`; then attach a symlink to `/etc/hosts` in it | 200; 400 `outside_test_data` |
| `/health` with the home folder stored | `test_data_root_ok: false` |

**Break attempt (mine):** one-line question ``compare with `/etc/hosts` ``. It passed, and the path reached `prompt.txt` (finding 1).

## Live diff command

```
diff -rq -x node_modules -x .git -x __pycache__ -x .venv -x installed.json -x approved-grants.json -x '.kirocrew-deps*' -x data -x .app_secret -x app-crons.json ~/.kiro/crew/apps/dental-crew /tmp/pre-111b898/dental-crew
```

| exclusion | reason |
|---|---|
| `node_modules`, `.git`, `__pycache__`, `.venv`, `.kirocrew-deps*` | `_COPY_IGNORE` (`kiro_crew/apps/manager_tree.py:133`): never copied |
| `installed.json`, `approved-grants.json` | gateway-owned, in `_COPY_IGNORE` |
| `data`, `.app_secret`, `app-crons.json` | kept across an Update (`builtin_adoption_apply.py:399`) |

No committed path has those names, so `-x` hides nothing. Pass = empty output, exit 0.

Now: exit 1, 31 lines: 28 differ, 3 only in the copy (`RELEASE-CHECK.md`, `v2-about-settings-1280-light.png`, `v2-run-save-wait-1280-light.png`), 0 only installed. Differing: `app.json`; backend checks, core, engine, prompts, routes, store, tests; BACKEND-CHECK.md, INTEGRATION-CHECK.md; `reports/ui/checks.json` + 12 PNGs; `ui/dist/index.mjs`; `ui/harness/shoot.mjs`; `ui/src` mock, screens-front, shared, types. `installed.json` `updatedAt` is 21:45:15Z (13:45 PST), not 13:34.

## Plan flaws

1. **(a) comes before the fix of finding 1.** Fix it in a new commit, make `/tmp/pre-<new>`, re-run these runs and inputs, then Update. Point (b) at the new copy.
2. **(b) needs the exclusions above.** A bare `diff -rq` always shows `installed.json`, `data/` and the copy's `node_modules`.
3. **(c) The check chat cannot see approvals.** The owner must log where each prompt showed and whether an outside read asked. A background prompt is refused after 180 s, which reads as `no_output` or `timeout`, not a bug.
4. **(d) Each Update shows the trust dialog again.** The pass mark must name one image (finding 6) and the commit it diffs against.

Not checked: live runs, the dialog on screen, read approvals, whether rejecting CL-001's packet clears `findings_pending`.
