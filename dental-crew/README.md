# Dental Crew

A demo Kiro Crew app for a dental office. It reads dental X-rays and photos with
dentist notes and test results, and drafts findings, claim packets, post-op
messages and Halloween portraits for a person to review.

Demo only. Not FDA-cleared. It never gives a diagnosis. The app starts empty;
the owner loads the fake practice from the repo's `test-data/` folder.

## What it needs

- Kiro Crew 0.13 or later.
- The `kas` or `kiro` agent backend. On `claude`, `codex` or `copilot` the
  agents' model pin and tools limit may not apply. `/health` lists the
  supported backends in `agent_backends`.
- Pillow, from the gateway bundle, for the portrait booth. Without it the
  booth answers `503 pillow_missing` and `/health` shows `pillow_ok: false`.

## Your data

- Images and notes you send go to the model provider your agent uses.
- Booth photos and prints sit in `data/runs/<run id>/`. Any agent on this
  host can read that folder (it is in `agentReadOnlyDirs`, read only).
- Discarding a print deletes its whole run folder. Deleting a run record
  deletes its folder too.
- Older data moved aside at the 0.4 start sits in `data/backups/`. The owner
  clears old ones with `POST /debug/prune-backups` (keeps the newest by default).

## Owner actions

Starting a run, every sign-off, the booth, the file menu rows and the debug
routes all ask the Kiro Crew owner (`ctx.require_owner`).

- **Read X-ray** (file menu on a .jpg or .png): opens that chart image.
- **Import into Dental** (file menu on a folder): starts a job that counts the
  files in it. Nothing is read or imported yet. See `GET /imports`.

## Tests

From `dental-crew/`, with the gateway's Python:

```
/Applications/KiroCrew.app/Contents/Resources/backend-dist/kirocrew-backend-arm64/bin/python3.12 -s -m unittest discover -s ../dental-dev/tests -t ../dental-dev
```
