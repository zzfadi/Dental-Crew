# dental-crew

Current release: **v0.6.2**. Install guide for people and agents: [INSTALL.md](INSTALL.md).

A [Kiro Crew](https://kiro.dev/docs/crew/apps/) app that helps a dentist review dental images.

Give it an X-ray or photo, plus any notes or test results. It returns structured
**findings for dentist review** (JSON) and a short summary. It is not a diagnosis tool.

**Demo only. Not FDA-cleared. Not for clinical decisions.** See the [fact label](docs/FACT-LABEL.md).

- `dental-crew/`: the app (manifest, backend, agents, skills, page)
- `docs/CONTRACT.md`: input and output formats
- `docs/architecture.html`: how the app sits on Kiro Crew, what we built ourselves, and the ideas tracker. Open it in a browser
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

Update after changes: Sync copies whatever folder the install points at, so install only from a release checkout.

1. Bump `version` in `dental-crew/app.json` (every Sync that changes Python needs a new version; see the dev skill).
2. Tag the release commit: `git tag v<version> <commit>` and `git push origin v<version>` (the owner does this).
3. Make a clean checkout of the tag: `git worktree add /tmp/dental-release-<version> v<version>`.
4. The owner points the install at it once: `kirocrew app update dental-crew --source /tmp/dental-release-<version>/dental-crew`. That folder becomes the recorded source, so a later Sync reads it too.
5. Wait about 15 s, then check `GET /health` and the version in About.

Never Sync from a feature branch or a working tree with uncommitted changes.

Traces for one test run (owner only): set `telemetry.traces_enabled` to true in Settings, start one AI run, then run `kirocrew trace show dental-crew-R-<run id>` (the run id is in the debug view). Turn traces off again after.

The app has four skills: `dental-image-analysis` (findings for dentist review), `claim-packet` (claim paperwork for planned work, no codes), `halloween-content` (fun content from a smile photo and X-ray, with the patient's OK; never clinical) and `dental-crew-dev` (how to build and test the app). It also adds a UI page (hub dashboard).

License: MIT

## How the app works (design since 0.4, current release 0.6.2)

**What it is.** A demo front office for a made-up practice: Today, Schedule, Patients, chart, Imaging, Plans, Claims, Messages (with a Halloween corner) and About. The app ships with no data: a fresh install has no patients, visits, claims or messages, and each screen says so. To try it, set the test-data folder (below), then open the hidden debug view (`#/debug`, owner only) and press "Load test practice": it loads the SYNTHETIC practice in `test-data/practice/`. Test images are public test images; a booth face photo is the person's own. The page is the product: AI work starts from its buttons and runs as a background job inside Kiro Crew, so it keeps going when you leave the page. AI actions: an image read, a chart note draft, a claim packet draft, a post-op message draft, a Halloween card and Ask Kiro (a question about one chart). Every AI result is a draft until a person accepts it. Contract: `docs/CONTRACT.md`. Design: `docs/design/V0.4-SPEC.md`. How to change it: `dental-crew/skills/dental-crew-dev/SKILL.md`.

**What changed from 0.3.4.** No Command Bar rows, no chat panel tab and no save tool server. The backend picks a backend-only reader agent (`dental-image-reader` for images, `dental-claim-writer` for claim packets) or a tool-less one-shot model call, reads the reply's last json block, checks it and saves a draft. A hidden owner-only debug view (`#/debug`) shows each run, and its "Open debug chat" button opens the read-only `dental-debug` agent. Settings live in the gateway's app config. The file menu gets "Read X-ray" on jpg and png files.

**How to update.** Back up first: `cp -Rp ~/.kiro/crew/apps/dental-crew/data ~/dental-crew-data-0.3.4`. Build the page (`cd dental-crew/ui && npm install && npm run build`). Then press Sync on Dental Crew in Apps > Library. The first 0.4 start moves the old data (`data/kv`, `data/runs`, `data/inbox`) into `data/backups/pre-0.4-<time>/` and starts empty; the test-data folder setting is kept. Steps and undo: `docs/design/V0.4-SPEC.md` section 9.

**Permissions it asks for.**

| permission | why |
|---|---|
| `api: /api/apps/dental-crew`, `/api/apps/dental-crew/*` | the page calls only its own routes and its own config |
| `storage: true` | the demo store in the app's `data/kv/` |
| `agentTurns: true` | runs its own reader agents (read tool only) and tool-less one-shot calls; tools stay behind the normal approval gate |
| `jobs: true` | each AI run is a host job, so it outlives the page and can be cancelled |
| `network: false` | no network calls of its own |
| `agentReadOnlyDirs` | agents cannot write `data/kv`, `data/runs`, `data/jobs` or `data/backups` |
| `backend.hooks` | app Python runs inside the gateway, with full Crew privileges |
| `contributes.fileMenuItems` | "Read X-ray" on jpg and png files opens the image in Dental |

The model provider still sees the images and notes a run sends.

**Set the test-data folder.** Open Dental > About > Settings and paste the full path to this repo's `test-data` folder, for example `/Users/<you>/Developer/Dental-Crew/test-data`. Only the owner can save it. The app checks it on every use: only a folder named `test-data` (after symlinks are resolved) that holds this app's `manifest.json` works. A run with a bad folder answers "The test-data folder is not set".

**Pumpkin Parlour (0.4.3).** Open Messages → Halloween corner. Choose a face photo file (the camera button shows only where the app may use the camera), add an optional X-ray, and choose a costume. With consent, Kiro sends the images to the model. The app-owned `pumpkin-artist` agent uses the `halloween-content` skill to design the lighting and makeup for that face. The app prints the design onto the photo and saves a downloadable JPEG. Change the model pin in `dental-crew/agents/pumpkin-artist.json` to switch the artist independently.

**Model per action.** Each reader agent file names its model, and that pin wins over the global `agent.model`: image reads and Halloween cards run on `claude-sonnet-5.5`, claim packets on `claude-haiku-4.5`, and notes, post-op messages and Ask Kiro on `dental-quick-writer`, `claude-haiku-5.5` (0.4.2). The debug chat uses the host's default model. Kiro Crew's per-app model setting does not reach app turns, so the agent files decide. Each run records `model` when Kiro Crew reports it (it does not yet, so it is null).

**Known limits.**
- The readers' `read` tool has no path limit. "Open only files marked (open)" is a prompt rule, so text in a note or image could steer a reader to read another file. It cannot write.
- A question can name a file in plain words, such as "read passwd in etc". The question box only stops literal paths, file names with an extension and encoded paths.
- Anyone who can save the app config can point the test-data folder at another folder named `test-data` that holds a valid manifest. Symlinks out of that folder are still refused.
- Roles in the page are a demo picker, not access control. The real check is `ctx.require_owner` (`owner_route` in `backend/routes.py`): debug routes, settings, run start, sign-offs, edits and the booth all ask for the dashboard owner.

To see the page without the backend, add `?mock=1` to the page address.
