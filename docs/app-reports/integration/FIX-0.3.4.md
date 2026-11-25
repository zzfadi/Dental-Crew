# Fix 0.3.4: Ask Kiro and Cmd+K agent, post-op privacy, Halloween title, plain paths

Base: main b54ce7d (0.3.3, installed). Branch `fix-034`, worktree `/tmp/fix-034`. Version 0.3.4 in `app.json` and `backend/mcp_server.py`. `fixtures/practice.json` is unchanged, so no migration runs, and `docs/reviews/` is untouched. Under `~/.kiro` everything was read only.

`K` = `/Applications/KiroCrew.app/Contents/Resources/backend-dist/kirocrew-backend-arm64/lib/python3.12/site-packages/kiro_crew`.

## 1. Ask Kiro opened a chat on an agent the chat could not find

Claim confirmed. `gateway.log` 02:12:00 and 02:18:03 PST:

```
File ".../dashboard/chat_turn/turn_admission.py", line 574, in _turn_admit
    raise UnknownMemoryStore(unavailable_agent_message(slot.agent))
kiro_crew.memory_stores.UnknownMemoryStore: Bot 'dental-crew--dental-analyst' is unavailable; restore it or choose a member
```

How a dashboard chat finds its agent:
- `_turn_admit` calls `resolve_session_agent_bindings`, then `K/config/loader_agents.py:184` `resolve_agent_bindings`, then `_resolve_agent_selection` (`:127`).
- Not a crewmate, so it uses `_materialized_kiro_agent` (`K/config/loader_snapshots.py:1019`). That lookup holds the names an agent file DECLARES, not its file name. An app's agent file is `<app>--<agent>.json`, while "the config inside keeps the app's own bare `name`".
- An unresolved name on a non-app slot raises the error above (`turn_admission.py:571-574`).

Checked with the gateway's own lookup on this Mac:

| name | `_materialized_kiro_agent` |
|---|---|
| `dental-crew--dental-analyst` (UI before) | `''`, not found |
| `dental-analyst` (declared name) | `'dental-analyst'` |
| `dental-crew/dental-analyst` | `''` |

The 4 Cmd+K commands already name `dental-analyst`. The host's listing (`contain_command_agents`, `K/apps/manifest_containment.py:276`, with `_app_registered_agent`) keeps that agent on all 4 (`dental-analyze`, `dental-explain`, `dental-claim`, `dental-halloween`). So only Ask Kiro and "Ask in chat instead" were wrong. Both use `ui/src/shared.tsx` `AGENT`.

App turns (`ctx.turns.run`) are different. They need the FILE name `dental-crew--dental-analyst` to count as the app's own agent (`K/apps/agent_turn_sdk.py:114-139`). So `backend/engine.py` `AGENT` stays as it is, and the 5 AI actions are unchanged.

Fix: `ui/src/shared.tsx:13` `AGENT = 'dental-analyst'`.

## 2. The post-op prompt carried medical history (live check #1)

Confirmed. `backend/prompts.py` added the whole appointment note, so A-019 sent "surgery, Remove #1 (FDI 18). Penicillin allergy."

Fix: `post_op_visit()` (`backend/prompts.py`) sends only the visit kind, plus the planned or scheduled procedures for teeth `#N` named in the note. The note text itself never reaches the prompt. A new line says: "Leave out all medical history: no allergies, medicines, conditions or test results."

The M-006 prompt now reads: `after: surgery visit (Surgical extraction (impacted)).`

## 3. A Halloween title held extra lines (live check #2)

Confirmed by the live check (H-bd98429a). Fix in `backend/checks.py` `save_halloween`: the title is capped at 80 characters (`too_long`), and `\r`, `\n`, U+2028, U+2029 and U+0085 are refused (`schema_invalid`).

## 4. A repo path was opened against the app bundle (live check #3)

Confirmed in `security_events.jsonl`. At 10:22:37, 10:50:31, 10:51:02 and 10:52:06Z, `dashboard file_read not_found` hit 3 paths together: `.../Resources/docs/CONTRACT.md`, `.../Resources/test-data/manifest.json` and `.../Resources/dental-crew/reports/batch/SUMMARY.md`. Each came right after the Dental page was opened.

Those 3 are exactly the backticked paths in `docs/FACT-LABEL.md` (lines 26, 32, 56). The About screen renders that file with the host `MarkdownRenderer`, which looks the paths up. `pairs[].source` is not rendered anywhere in the UI. The installed store's copy is never shown.

Fix: `plainPaths()` (`ui/src/shared.tsx`) turns any repo-relative path (`docs/`, `test-data/`, `dental-crew/`, `reports/`, `skills/`, `backend/`, `fixtures/`) into its plain file name. Every `MarkdownRenderer` passes through it: the fact label, credits, notes, follow-ups and claim packets. That also covers stored text, such as an agent-written packet.

## Tests

| test | covers |
|---|---|
| `TestFix034.test_chat_and_commands_name_the_declared_agent` | the UI agent equals the declared name; all 4 commands name it, and it is among the gateway's own agents; `engine.AGENT` unchanged |
| `test_post_op_prompt_has_no_medical_history` | M-006: no "Penicillin" or "Remove #1", the rule present; a note "Post-op check" gives `surgery visit.`; no appointment gives `a dental visit` |
| `test_halloween_title_one_line_max_80` | the live-check title, `\r`, U+2028 refused; 81 characters refused; 80 accepted |
| `test_ui_shows_repo_paths_as_plain_text` | every `MarkdownRenderer` goes through `plainPaths` |
| harness `fix034_ask_kiro_uses_declared_agent` | Ask in chat from Imaging IMG-014, Claims CL-001 and Messages M-006: agent `dental-analyst`, `autoSend` false |
| harness `fix034_about_shows_paths_as_plain_text` | About shows `CONTRACT.md` and `SUMMARY.md` with no `docs/` or `dental-crew/reports/` |
| harness `refused_run_plain_sentence_and_ask_in_chat` | now expects `dental-analyst` |

| check | result |
|---|---|
| Backend tests, worktree / full `git archive` copy | `Ran 64 tests` / `OK` (4 new), both |
| `_validate_source_path` on an app-only archive copy | `[]`, 0 errors |
| typecheck / build | 0 errors / exit 0 |
| `shoot.mjs` | 45/45 (2 new); one run had a timing miss on `today@320/dark`, and the rerun passed |
| `ui/harness/plainpaths.mjs` (node) | 12 cases, 0 failures |
| `live.mjs` (fresh server) | 11/11 |

Break try: a fresh subagent saw only the diff and the touched files.
- The post-op prompt held: odd notes, `#99` and no `#` all gave no note text.
- No UI path still passes `dental-crew--dental-analyst`.

It found 3 breaks, all fixed:
1. `plainPaths` ate only the closing backtick of `./`, `~/` and `/Users/...` paths, and missed backslashes.
2. `plainPaths` rewrote URLs and longer words (`.../blob/main/docs/a.md`, `mydocs/`).
3. The title check let `\x0b`, `\x0c` and `\x1c-\x1e` through.

Now a whole path-like code span becomes its file name (URLs are kept), and a bare path is rewritten only at the start of a word. `ui/harness/plainpaths.mjs` runs 12 cases with 0 failures. The title refuses every control character (`\x00-\x1f`, `\x7f`, U+0085, U+2028, U+2029), with 3 more cases in the test.

## Why each save asks, and the ways to ask less (read only; nothing changed)

Why it asks: an app turn has no chat tab, so its approval has no owning slot (`K/slack/gateway_runtime/turn_approvals.py:251-262`). With no owner and no opt-in, "an unowned background command always prompts" (`:466-481`, logged as `app.unowned_no_implicit_trust` → `not_auto_approved`). The app's own `autoApprove` is stripped for a third-party app (`K/apps/bridges_mcp.py:1071-1088`), so the app cannot turn it off itself.

Ways Crew supports, each one the owner's own choice:

| way | code | effect | risk |
|---|---|---|---|
| Gateway approval mode `auto` (`agent.approval_mode`, or the CLI `--approval` flag) | `turn_approvals.py:140-145` (`follows_approval_mode`), `:162-168`, `:285-297` | app turns on the app's OWN agent approve calls the tool gate did not deny, without a prompt; logged `approval_mode_auto_approve` | it is gateway-wide: every channel turn also follows `auto`; a policy that denies `trust` still prompts |
| `hooks.auto_approve_sources` listing the `app` source | `turn_approvals.py:265-280` | every tool call from every app's turns is approved, unattended | covers all apps, not only Dental Crew, and every tool they call, not only the save |
| "Always allow" on the save prompt | the prompt offers `allow_always` with scopes `session`, `workspace`, `user` (seen in run R-14ea699279ce's transcript, line 25) | later saves of that tool may skip the prompt | each run is a new session and a new workspace folder, so only `user` scope would carry over; the code path that keeps it was not traced |

None is recommended here.

## Skipped

- No live chat turn on `dental-analyst`.
- No live check that the host markdown stops probing plain file names.
- The "Always allow" scope path was not traced in code.
- `pairs[].source` is left in `fixtures/practice.json`, since changing it would change the fixture hash. It is never shown.
