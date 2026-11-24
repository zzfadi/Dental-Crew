Install OK: yes
Test-data folder saved: no
Test-data folder passes the app check: yes

# Install check: dental-crew 0.2.0 (6040972)

Checked 2026-11-23 15:51 PST. This check was read-only. It opened no app route and started no run.

## 0. Gate

`installed.json` `updatedAt` is `2026-11-23T23:33:48Z`, newer than `21:45:15Z`. The Update finished about 18 minutes before the check, so the 60 s wait was already met.

## 1. Live diff

```
diff -rq -x node_modules -x .git -x __pycache__ -x .venv -x installed.json -x approved-grants.json -x '.kirocrew-deps*' -x data -x .app_secret -x app-crons.json ~/.kiro/crew/apps/dental-crew /tmp/pre-6040972/dental-crew
```

Result: no output, exit 0. **Pass.** No path differs, so the 2-minute rerun was not needed.

## 2. installed.json

| field | value |
|---|---|
| version | `0.2.0` |
| enabled | `true` |
| updatedAt | `2026-11-23T23:33:48Z` |
| source | `/Users/fadialzuabi/Developer/kiroween2026/dental-crew` |

## 3. Tool-server check

The lines below are from `/Users/fadialzuabi/.kiro/agents/dental-crew--dental-analyst.json`:

```
9:    "@dental-crew:store"
14:    "dental-crew:store": {
15:      "command": "/Applications/KiroCrew.app/Contents/Resources/backend-dist/kirocrew-backend-arm64/bin/python3.12",
16:      "args": [
17:        "-s",
18:        "/Users/fadialzuabi/.kiro/crew/apps/dental-crew/backend/mcp_server.py"
```

- `dental-crew:store` is listed under `mcpServers`.
- `args` ends in `.../dental-crew/backend/mcp_server.py`.
- `grep -c autoApprove` finds 0 lines.

**Pass.**

## 4. Stored test-data folder

`~/.kiro/crew/apps/dental-crew/data/kv/settings.json`:

```
{
  "test_data_root": "",
  "uploads_enabled": false
}
```

**Not saved.** `test_data_root` is still empty, so AI runs will answer `test_data_root_unset`. The old `uploads_enabled` key is still there. The new code ignores it and removes it on the next `PUT /settings`. This is a note, not a fail.

## 5. check_root on the owner's folder

The signature is `check_root(root: str) -> tuple[Path, list]` (`backend/core.py:145`). It was run from `/tmp/pre-6040972/dental-crew` with the gateway Python and `PYTHONDONTWRITEBYTECODE=1`:

```
check_root('/Users/fadialzuabi/Developer/kiroween2026/test-data')
-> OK /Users/fadialzuabi/Developer/kiroween2026/test-data, 27 entries
```

**Pass.** The owner's folder step (About > Settings, Check) should save this folder.
