# dental-crew

A [Kiro Crew](https://kiro.dev/docs/crew/apps/) app that helps a dentist review dental images.

Give it an X-ray or photo, plus any notes or test results. It returns structured
**findings for dentist review** (JSON) and a short summary. It is not a diagnosis tool.

**Demo only. Not FDA-cleared. Not for clinical decisions.** See the [fact label](docs/FACT-LABEL.md).

- `dental-crew/`: the app (manifest, agent, skills)
- `docs/CONTRACT.md`: input and output formats
- `test-data/`: public or synthetic sample data only. It keeps its own licenses (CC0 / CC-BY); the MIT license covers code only. CC-BY items need credit when redistributed: see `test-data/MANIFEST.md`

## Privacy
No real patient data in this repo. Use `private/` locally (git-ignored). Images may leave this
machine to the model provider your Crew agent uses. Do not use real patient photos
without consent/approval. Check which model that is before using real data.

## Install (local)
```
cd dental-crew/ui && npm install && npm run build   # build the UI page
cd ../..
kirocrew app install ./dental-crew
```

Update after changes: run `kirocrew app update dental-crew` in your own terminal, or press Update in Apps > Library.

The app has two skills: `dental-image-analysis` (findings for dentist review) and `halloween-content` (fun content from a smile photo and X-ray, with the patient's OK; never clinical). It also adds a UI page (hub dashboard) with a Halloween tab.

License: MIT

## UI v2 (version 0.2.0)

**What it is.** A demo front office for a made-up practice: Today, Schedule, Patients, chart, Imaging, Plans, Claims, Messages (with a Halloween corner) and About. Patients and visits are SYNTHETIC. Images are the public test images. Four screens start real agent runs on the app's own `dental-analyst` agent: an AI read of an image, a chart note draft, a claim packet draft and a post-op message draft, plus Halloween cards. Every AI result is a draft until the dentist accepts it. API: `docs/API.md`. Design: `docs/design/UI-V2-SPEC.md`.

**How to update.** Build the page (`cd dental-crew/ui && npm install && npm run build`). Then press Update on Dental Crew in Apps > Library. The dialog lists "Paths it calls", built from `app.json`, and says Kiro Crew has not reviewed the app's code. Press "Trust this app and update". The full owner steps and checklist are in `dental-crew/reports/integration/RELEASE-CHECK.md`.

**Permissions it asks for.**

| permission | why |
|---|---|
| `api: /api/apps/dental-crew`, `/api/apps/dental-crew/*` | the page calls only its own routes |
| `storage: true` | the demo store in the app's `data/kv/` |
| `agentTurns: true` | runs on its own `dental-analyst` agent; tools stay behind the normal approval gate |
| `network: false` | no network calls of its own |
| `backend.hooks` | app Python runs inside the gateway, with full Crew privileges |
| `mcpServers.store` | a small local tool server; four save tools that write only `data/inbox/`. Saves are not automatic: Kiro Crew asks you to approve each save (a tool approval prompt in the dashboard, or Slack if connected). An unanswered prompt is refused after 3 minutes. |
| `contributes` | four Command Bar rows and a "Dental patient" chat panel tab |

The agent's model provider still sees the images and notes you choose to send.

**Set the test-data folder.** Right after the update, AI runs answer "The test-data folder is not set". Open Dental > About > Settings. In "Test-data folder (full path)", paste the full path to this repo's `test-data` folder, for example `/Users/<you>/Developer/kiroween2026/test-data`, and press Check. The role picker must be a dentist or office manager. Only a folder named `test-data` (after symlinks are resolved) that holds this app's `manifest.json` is accepted. The app reads, attaches and sends only files inside it.

**Known limits.**
- The agent's `read`, `glob` and `grep` tools have no path limit (integration review r3 #9). "Read only under test-data" is only a prompt rule, so text in a note or image could steer the agent to read another file. The live test checks whether such a read asks for approval.
- A question can name a file in plain words, such as "read passwd in etc". The question box only stops literal paths, file names with an extension and encoded paths.
- The Command Bar row "Dental: read an X-ray or photo" passes its argument to the agent as typed. Only a prompt rule asks for a path under `test-data/`.
- Anyone using the page as a dentist or office manager can point the test-data folder at another folder named `test-data` that holds a valid manifest, for example one they made in `/tmp`. Symlinks out of that folder are still refused.

To see the page without the backend, add `?mock=1` to the page address.
