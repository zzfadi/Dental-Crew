# Final review: dental-crew (HEAD 7cdd97e)

Checked: manifest vs docs (kiro.dev/docs/crew/apps/manifest), installed apps, UI, outputs, credits, secrets, network.

1. **blocker?** No blockers found.
2. **low** `dental-crew/app.json:25-34`: `ui` block is correct. `entry` + `pages[].route/label/icon` match the docs example (`/apps/<name>`, Lucide `Stethoscope`). Installed apps use `/<name>` (file-explorer, mochi); both are valid. No fix.
3. **med** `~/.kiro/crew/apps/dental-crew/app.json`: installed copy is old (no `ui`, old agent, old dist). It gets the UI only after an update. The agent shell is refused by the owner check. Fix: owner runs `kirocrew app update dental-crew` (or reinstall `./dental-crew`) in a normal terminal, then restarts the dashboard. Put this line in README.
4. **low** `README.md:17-19`: Install section has no update step, no UI build step (`cd dental-crew/ui && npm install && npm run build`), no mention of Halloween skill or UI. Fix: add 3 lines.
5. **low** `dental-crew/reports/smoke-test.md:7,18,35,69`: stale. Says "failed", "disabled", "not installed", and "Manifest page returned 404". The page exists now and the app is installed and enabled. Fix: add a one-line "Superseded" note at the top.
6. **ok** Clinical vs Halloween: separate tabs (`ui/src/index.tsx:86-102`), Halloween tab says "Not clinical output" (`:66`). No clinical data feeds Halloween. Cases tab loads only `reports/batch` and `fixtures`; Halloween loads only `reports/halloween` (`ui/src/data.ts:12-13,22-23`).
7. **low** `reports/halloween/candy-corn-grin.md:21`, `skeleton-smile.md:21`: credit paths show `gingivitis` in file names inside the fun tab. Fix: show the Commons title only, or accept.
8. **ok** Disclaimer: 16/16 result JSONs carry the exact line (`reports/batch/*.json`, `fixtures/smoke-result.json`); UI prints it per card (`ui/src/data.ts:7`). "diagnosis" appears only in the disclaimer, in "never say" rules (`SKILL.md:24`, `agents/dental-analyst.json`) and the Halloween ban list. No claim of diagnosis found.
9. **med** CC-BY credit: `halloween/candy-corn-grin.md:22`, `tiny-monster-mix.md:16`, `test-data/MANIFEST.md:37`: the Zenodo X-rays (16645076, 16745408) name the dataset and link, but not the authors or title. CC-BY needs author, title, license link. Fix: add the author list and dataset title from each Zenodo record, in these two credits and in MANIFEST.md.
10. **low** Cases tab (`ui/src/index.tsx` cards) shows image paths only, no pictures, so no credit is needed there. If images are ever shown, add a credit line. Halloween SVGs are drawings, with credits listed under each sample. Commons CC-BY-3.0 (panoramic) credit has author. OK.
11. **ok** Privacy: no real patient data found; test-data is public or marked SYNTHETIC; EXIF stripped; `private/` is git-ignored and absent; no `.env`, key or token matches. 75M repo size is fine.
12. **ok** Network: `permissions.network:false`; UI source has no `fetch`/URL calls; data is bundled at build (`data.ts:1`). Agent tools are read/glob/grep only.
13. **low** `docs/reviews/*.md` are untracked (3 files + this one). Fix: `git add docs/reviews` before push.
14. **low** Not checked: opening the UI in a live dashboard (installed copy is old), and a run through the installed app. The skill was only followed by hand.

**Verdict: ready to push** (fix #9 first if you want the CC-BY credits fully correct; #3 is needed before the UI shows in the dashboard).
