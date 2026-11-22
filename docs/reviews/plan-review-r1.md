# Plan review r1 (dental-crew)

Checked: kiro.dev crew/apps + manifest pages, installed app.json files. Not read: powers, agent-plugins spec, SDK page.

1. **Dashboard and UI are one thing.** A Crew app has `ui.pages` (route `/apps/<name>`, served by the hub) plus optional `backend`. Fix: merge Round 3 into one "UI page" item. Add a `backend` only if you need uploads or storage.
2. **Vision is not a skill call.** A skill is only instructions. The agent's own model reads images; no model is "called". Fix: SKILL.md tells the agent to open the image file. Smoke-test that the chosen model accepts images. For a batch or the UI, add a backend or MCP server that calls a vision API. State which.
3. **Round 2 depends on A and B.** The skill must read A's files and B's output format. Fix: in Round 1, write a short contract first: file layout in test-data/, filenames, and a JSON schema for analysis output. Both sides follow it.
4. **Missing pieces in the plan.** No owner for the fun-content skill or the dentist notes and test results format. Fix: put both in the contract. Give the Halloween skill its own folder and its own owner.
5. **Privacy.** Real patient photos must never reach the repo, logs or a cloud model unasked. Fix: .gitignore a `private/` folder. Use synthetic or public de-identified data only. Strip EXIF. Say plainly which model sees the images.
6. **Medical disclaimer.** Output is not a diagnosis. Fix: every analysis and Halloween output carries a fixed disclaimer line. The skill says "findings to review by a dentist", never "diagnosis". Halloween content must not be mixed into clinical output.
7. **Licenses.** Open Dental is GPL, and dental X-ray sets often limit use to research or ban redistribution. Fix: MANIFEST.md lists license and URL per file. Commit only CC0/CC-BY items. Link the rest instead of copying. Do not copy Open Dental code.
8. **Manifest basics.** Needs name (kebab-case), version (X.Y.Z), displayName, description. Skills are directories. Fix: add `license`, `minKiroCrewVersion`, `permissions`. Run `kirocrew app dev dental-crew` for the smoke test.
9. **Kiro platform pieces (goal 6).** Not mapped. Fix: name them in the plan. Candidates: a cron for batch runs, artifacts for reports, the knowledge library for dental guidance, Powers for packaging. Decide use or skip for each.
10. **Repo hygiene.** The repo has no commits. Fix: first commit adds README, LICENSE, .gitignore and the contract. Then both workers branch from it, to avoid conflicts.
