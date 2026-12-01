---
inclusion: always
name: dental-crew
description: What this repo is and the product rules every change keeps
---

# Dental Crew

A Kiro Crew app for a dental office. The UI is only the screen; Kiro agents do the work.

## Where things are

- `dental-crew/` is the app that gets installed: `app.json`, `backend/`, `ui/`, `agents/`, `skills/`.
- `dental-dev/` holds tests and the UI harness. Install does not copy it.
- `test-data/` holds every test source. Never put demo data under `dental-crew/`.
- `docs/architecture.html` is the living tracker. Update it when a feature ships.
- `.kiro/` holds this repo's Kiro skills, agents and steering. The app's own copies in `dental-crew/skills` and `dental-crew/agents` are what ships; keep both in step.

The `dental-crew-dev` skill has the full map, the run flow, and the test commands.

## Product rules

- Findings are for dentist review, never a diagnosis. Every AI screen shows the FDA demo label.
- No made-up insurance (CDT) codes.
- Every AI feature runs through a real Kiro agent turn (`ctx.turns.run` with an agent file, a skill and a model in the manifest). A local-only fake of the result does not count.
- A person accepts every AI draft.
- A redesign means a fully new interface in the asked theme, not a panel added to the old one.
- Agent prompt input uses a character allowlist, not a blocklist, and no file path may get through.
- Keep `apps.dental-crew.model` as the owner set it.

## Privacy

The repo goes public on submission. Never commit secrets, tokens, emails, personal paths or real patient data.
