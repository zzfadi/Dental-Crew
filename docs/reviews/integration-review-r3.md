# Integration review r3: 858fbd9 (dental-crew 0.2.0)

Read from a copy at `/tmp/int-858fbd9`. Backend tests there: `Ran 26 tests` / `OK`.

Passes: no `shell=True`, `eval`, `subprocess` or network import in `backend/`. MCP save checks run id shape (`checks.py:18`), `expect.json`, the tool-to-action map and the `done` marker (`mcp_server.py:88-104`). The backend re-checks the inbox file (`engine.py:194-196`). The Halloween SVG renders through `<img src=data:...>` (`ui/src/halloween.tsx:27`), so scripts cannot run. Image reads resolve symlinks and stay inside the root (`core.py:97-98`), with a 15 MB cap (`routes.py:24,436`).

## Findings

1. **High. The installed copy is not 858fbd9.** `~/.kiro/crew/apps/dental-crew/installed.json` shows `updatedAt 2026-11-22T21:34:12Z`, version 0.2.0, source = the live `dental-crew/` folder. `diff -rq` against the copy: `backend/routes.py`, `backend/store.py` and `fixtures/practice.json` differ. These are the UX chat's uncommitted edits (`git status`). `ui/dist` is the same as the commit, so the new backend fields (`patient_name`, `image_type`) run under the old UI. Fix: commit and build the UX round, re-run the tests, then Update again, and record the commit hash.

2. **High. `autoApprove` is not in effect.** The registered `~/.kiro/agents/dental-crew--dental-analyst.json` has `mcpServers."dental-crew:store"` with only `command`/`args`, and `allowedTools` is null. The gateway strips a third-party app's `autoApprove` (`kiro_crew/apps/bridges_mcp.py:1071-1088`). Each save in a background `ctx.turns.run` waits for an approval. A run with no approval times out after 300-420 s (`engine.py:17-19`). Fix: tell the owner to expect and approve the save prompt in the live test. Remove the claim that saves are auto-approved.

3. **Medium. The trust prompt quoted in section 5 step 1 does not exist.** No string "Python inside Kiro Crew" or "small local tool server" is in the gateway. The real dialog is generic. It has a "Trust this app and update" button, a "Paths it calls" list, and "has not reviewed this app's code" (`static/dist/assets/first-load-shared-CUrTu998.js`). A local-folder update copies the recorded source (`apps/routes_install.py:279-330`). Fix: quote the real labels and say the list is built from `app.json`.

4. **Medium. Section 5 step 6 checks the wrong file.** `~/.kiro/mcp.json` does not exist. The server is registered in `~/.kiro/agents/dental-crew--dental-analyst.json` as `python3.12 -s <abs>/backend/mcp_server.py`. Step 1's "installed copy is 0.1.0 today" is also out of date. Fix: point step 6 at the agent file and drop the version line.

5. **Medium. Any page user can widen file reads.** `PUT /settings` accepts any absolute folder that has a `manifest.json` (`routes.py:161-171`). The role comes from a `user_id` the client picks (`core.py:47-55`, "Demo roles, not access control"). The test-data root could become `/Users/<name>`. Fix: allow only a root whose resolved path ends in `/test-data` and holds this app's manifest, or one owner-set path.

6. **Medium. The uploads toggle does not match its text.** `attach_image` passes `allow_outside` (`routes.py:346`). `get_image_file` (`routes.py:434`) and `start_run` (`routes.py:525,550-551`) do not. So an outside image attaches, then fails with `outside_test_data`. The About text says "any JPEG path on this Mac can be ... sent to the model provider", which is false. Fix: remove the toggle.

7. **Low. `save_analysis` has no size or CDT check.** `contract_schema.json` has no `maxLength`/`maxItems`. `check_payload` for `save_analysis` checks only the schema and `image_path` (`checks.py:126-133`). A CDT code in `finding` text is stored and shown. Fix: add length caps and run `CDT_RE` over the result strings.

8. **Low. Note and plan paths skip the root check.** `prompts.py:29,58` use `abs_test_path`, which does not resolve or check the path. Only image paths are checked. The paths come from fixtures, which another chat is editing. Fix: send them through `resolve_image_file` (or a twin for `.md`/`.json`).

9. **Low. The agent's `read`/`glob`/`grep` have no path limit.** `agents/dental-analyst.json`. "Read only under test-data" is a prompt line (`app.json` `dental-analyze`). Text inside a note or image could steer the agent to read other files and put them into a saved draft, which also goes to the provider. Fix: in the live test, confirm a read outside test-data asks for approval. Name this limit in the README.

## Plan from here

10. **High. Steps (a) and (b) are already out of order.** (b) ran at 13:34 PST while (a) is still editing. That forces (e) no matter what (d) finds, and (c) would test mixed code. Fix: freeze first. Commit (a), rebuild `ui/dist`, then run the 26 tests and the harness. Do one Update.

11. **Medium. A step is missing between (a) and (b).** No one reviews or tests the UX commit before the owner trusts it. Fix: add a short check: tests, harness, and `diff -rq` of the installed copy against the commit after Update.

12. **Medium. An agent chat cannot do most of (c).** It cannot press Update or Trust, see the Dental page, pick "You are", or answer the save and read approvals. Those prompts go to the owner. The app routes need the owner's dashboard session (`require_owner_dashboard_request`, `routes_install.py:77`). Spawn policy shows only as an `agent_refused` run error (`engine.py:43-45`). Fix: run (c) as an owner-driven checklist, with the chat reading run records and logs.

13. **Medium. Timeouts will bounce (c) and (d).** Because of finding 2, an unanswered approval looks like a `timeout` bug. Fix: before (c), agree that the owner approves each save, and log which prompt appeared.

14. **Low. (f) has no pass mark.** Fix: (f) passes when `diff -rq` against the commit is empty, each action has one `succeeded` run, and the second run on IMG-001 gets a new `session_key`.

Not checked: the UI live, the Command Bar rows, read approvals.
