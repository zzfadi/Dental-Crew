Live check: fail (build 0.3.3). 8 of 8 runs pass, but the second IMG-014 read was not run.

0.3.3, installed 2026-11-24T06:16:28Z, copy `/tmp/pre-b54ce7d/dental-crew`. Read-only, 02:45-03:00 PST: runs.json, run folders, inbox, transcripts (`~/.kiro/sessions/*/sess_*/messages.jsonl`), `security_events.jsonl`, `gateway.log`. Not counted: the 5 earlier failed runs.

## Runs

All `succeeded`, agent `dental-crew--dental-analyst`, `error: null`, reply `saved`, `done` file, `session_key` = `dental-crew-<own id>` (8 different).

| # | run (PST) | action, target | image seen | files read before save | save asks (wait) | contract | in store |
|---|---|---|---|---|---|---|---|
| 1 | R-e5818d6debcf 22:29 | claim packet CL-001 | n/a | SKILL, contract, accepted_result, plan | 1 (13 s) | ok | CL-001 `ready` |
| 2 | R-f596ee718f2b 22:39 | post-op M-006 | n/a | none named | 1 (5 s) | ok | M-006 `to_send` |
| 3 | R-84c881cc2397 22:39 | Halloween P-002 (IMG-003 + IMG-002) | 2 attached | SKILL, style | 1 (15 s) | ok | H-bd98429a `kept` |
| 4 | R-fcf9b9bae116 22:40 | Halloween P-002 again | 2 attached | SKILL, style | 1 (4 s) | ok | H-ffedf628 `kept` |
| 5 | R-9899aea669b9 22:42 | AI read P-008 IMG-009 | 1 attached | SKILL, fdi, contract | 1 (41 s) | ok, 8 findings | AN-8ebd26cc |
| 6 | R-90b42324e963 22:45 | AI read P-011 IMG-014 | 1 attached | SKILL, fdi, contract | 1 (5 s) | ok, 5 findings | AN-7f7e5632 (draft) |
| 7 | R-b12b13e17c8e 02:20 | chart note P-001 IMG-001 | n/a | contract, current_result | 1 (9 s) | ok | N-0d4ee8b1 `final` |
| 8 | R-f945fb70951a 02:22 | chart note P-010 IMG-012 | n/a | contract, current_result | 1 (6 s) | ok | N-4c804d69 `final` |

- **Image seen:** the first message's `images` holds the JPEGs, before any save.
- **Reads:** every file each prompt named (incl. `fdi.md`, `contract.md`, `style.md`) was read with `success: true` before the save. No other file was read. Every `prompt.txt` names only `test-data/` or app-folder files.
- **Approvals:** reads `auto_approved` within 1 s. Each save: `not_auto_approved` (`app.unowned_no_implicit_trust`), then the owner's accept. 1 try per run, 0 retries, 0 refusals, no outside read.
- **Results:** all pass the copy's `checks.check_payload`. No CDT-like code. "diagnosis" only as "Not a diagnosis". Analyses and notes end with the fixed disclaimer. The claim packet ends "...Not billing advice." and has "X-rays go out unmarked".
- **Logs:** no `kirocrew.app.dental-crew` line since the Sync. Only "Expiring idle session" for runs 1-6.

## Pass mark (RELEASE-CHECK.md "For the checker")

| row | run | met |
|---|---|---|
| AI read succeeded | 6 (IMG-014, as named). Run 5 is an extra read. | yes |
| chart note succeeded | 7 and 8. The row named Cora Calculus (P-011); the note was judged on P-001 and P-010 instead. | yes, on another target |
| claim packet succeeded | 1 (CL-001) | yes |
| post-op message succeeded | 2 (M-006) | yes |
| Halloween card succeeded | 3 and 4 (P-002) | yes |
| second IMG-014 read with a new `session_key` | none | **no** |
| live diff empty | see below | yes |

**Uncovered row:** the second AI read on IMG-014. One press covers it: Imaging → IMG-014 → Run AI read. The key rule gives every run its own key, so a new `session_key` is expected. That was not seen live.

## Findings

1. **Medium. The post-op text repeats a health detail.** `backend/prompts.py:129-130` adds the whole appointment `note` ("Remove #1 (FDI 18). Penicillin allergy.") to the prompt. The M-006 SMS draft now says "since you have a penicillin allergy". Fix: pass only the visit kind and procedure, and tell the agent to leave out medical history.
2. **Low. A Halloween title holds extra lines.** H-bd98429a's title is "The Moonlit Piano-Key Grin\n\nMade with the patient's OK.". Fix: in `backend/checks.py` (`_str` for title), refuse newlines and cap the title at 80 characters.
3. **Low. A repo-relative path is opened against the app bundle.** The dashboard tried 4 times to read `/Applications/KiroCrew.app/Contents/Resources/dental-crew/reports/batch/SUMMARY.md` and got `not_found` (at 04:06, 06:37, 06:47 and 10:22 UTC). This is `pairs[].source` in `fixtures/practice.json`. Fix: show it as plain text, or drop the link.
4. **Low. Choosing the app's agent in a chat fails.** `gateway.log` 02:12 and 02:18 PST show "Bot 'dental-crew--dental-analyst' is unavailable" for dashboard chats. App runs are not affected. Fix: none needed in the app. Note it in the README.

Not checked: the bell or dashboard spot where each save prompt showed, since no owner notes came with the go. Also not checked: whether the findings are clinically right.

## Live diff

```
diff -rq -x node_modules -x .git -x __pycache__ -x .venv -x installed.json -x approved-grants.json -x '.kirocrew-deps*' -x data -x .app_secret -x app-crons.json ~/.kiro/crew/apps/dental-crew /tmp/pre-b54ce7d/dental-crew
```

Result: no output, exit 0. `installed.json` `updatedAt` is still `2026-11-24T06:16:28Z`.
