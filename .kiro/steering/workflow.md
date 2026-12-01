---
inclusion: always
name: workflow
description: Versions, git, release and review habits for this repo
---

# How we work

## Versions

- Every real feature change bumps the version in `dental-crew/app.json`.
- Use a patch bump (0.6.2 to 0.6.3), not a minor bump.
- Update `app.json`, the version test and the docs together.
- Owner screenshots go into the app itself (`app.json` `screenshots` plus image files) as a patch release.

## Git

- Agents cannot push `main`. Each change goes on a branch and a PR.
- Keep `git push` in its own command, apart from add and commit.
- Merging needs the owner to say "merge". "Commit and push" is not a merge.
- Do not use `rm -rf` in agent shells. Copy into a new folder instead.

## Release

1. Merge the PR.
2. Tag the merge commit and push the tag.
3. Move the release worktree (`dental-crew-release`) to that tag.
4. Only then ask the owner to press Sync in Apps > Library.

If `kirocrew app install` or enable is refused from an agent shell, do not retry. Give the owner the command.

## Checks

- All tests pass before a commit (see the `dental-crew-dev` skill).
- Before a release, run the gateway's update check (`_validate_source_path`) on an archive of the commit.
- Compare the app only against the Kiro Apps docs: overview, build-first-app, manifest, sdk, publishing.

## Cost

- Keep reviews lean: no extra re-check rounds. Let started agents finish.
- Subagents run on Opus. Keep agent rounds small and do small checks inline.
- Defer heavy steps until a design is settled.
