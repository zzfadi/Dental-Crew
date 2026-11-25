Facts OK: yes

Non-author re-check, 2026-11-24 18:58-19:08 PST. Diff `git diff 3df8728 d9536cc -- docs/`. Gateway source: `/Applications/KiroCrew.app/Contents/Resources/backend-dist/kirocrew-backend-arm64/lib/python3.12/site-packages/kiro_crew/` (K below).

| # | Old finding | Verdict | Note |
|---|---|---|---|
| 1 Med | Slide 2 "host default" | Fixed | Now opus 5.5, debug chat "unproven", app setting row. Trace confirmed below |
| 2 Low | dependencies "dropped" | Fixed | Moved to "Never used: manifest" |
| 3 Low | Slide 6 headline | Fixed | "Not used: none needed now", 6 plain words |
| 4 Low | "Three gaps" | Fixed | "Two 0.3.4 gaps now used" |
| 5 Low | Version 0.4.0 | Fixed | Slide 1, notes header, Identity row say 0.4.1 |
| 6 Low | Group 4 count | Fixed | Notes 12 rows; slide 6 shows 5+3+4=12, useAppInfo added |
| 7 Low | "Matches example" | Fixed | "Hooks, not entryPoint" |
| 8 Low | Launchpad | Fixed | "Library tiles", "Dashboard extras" |
| New Low | Slide 2 "App model setting" row | Minor | Its "Ours" cite is Crew source (`agent_turn_sdk.py:315`), not a repo path; label "unread" is terse. True in substance |

Slide rules on changed slides (1, 2, 3, 6, 8): headlines 3-6 words, plain; slide 2 prose 16 words, slide 8 list 23; labels 1-4 words; tables or boxes. Pass.

## Model trace: confirmed

- `K/apps/agent_turn_sdk.py:280-288`: `run(key, text, *, agent, timeout_secs, cancel_ack_secs)`. No model argument.
- `K/apps/agent_turn_sdk.py:314-315`: `get_or_create(key, agent=asked, owning_app=self._app)`. No `app_name`.
- `K/apps/agent_turn_sdk.py:68`, `:443`: one-shot uses `kirocrew-lite`, `get_or_create(key, agent=_ONESHOT_AGENT)`. No `app_name`.
- `K/session_allocation_parts/get_or_create.py:631`, `:635`: `app_name` defaults to `""`; `owning_app` does not set it.
- `K/session_allocation_parts/get_or_create.py:972-977`: model resolved with that `app_name`.
- `K/config/loader.py:592-601`: tier 2 agent pin, then `app_model_pin(config, app_name)`, then `agent.model`. `loader.py:478`: empty `app_name` returns `""`.
- Config: `agent.model` claude-opus-5.5; `~/.kiro/agents/kirocrew-lite.json` model `auto`.

Result: image and Halloween on sonnet 5.5, claim on haiku 4.5, note, post-op and ask on opus 5.5. The owner's `claude-haiku-5.5` is never read by these turns.

Supported way to choose a model per turn without changing Crew: ship a pinned agent file and send the action through `ctx.turns.run(..., agent=...)`, as reader-vision and reader-text do. `run_oneshot` has a fixed agent and no model option. `ctx.turns` has no model argument.

## Not checked

Live runs (no proof of the model actually served); debug chat path (`useChatLauncher` to `dental-debug`); rendering at 1280 and 360 px after slide 2 grew to 11 rows; docs pages (not re-fetched; unchanged rows only).
