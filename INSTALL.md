# Install Dental Crew into Kiro Crew (for an AI agent)

Read this, then install the app for the person. Only the gotchas are here.
Dental Crew is a demo, not a medical device. No real patient data.

```
App:      dental-crew   (needs Kiro Crew 0.13.0+)
Repo:     git@github.com:zzfadi/kiroween2026.git   (PRIVATE)
Folder:   dental-crew
Release:  v0.6.2
```

## 1. Kiro Crew

Check `kirocrew --version`. If missing, ask the person first, then:

```bash
curl -fsSL https://download.crew.kiro.dev/cli.sh | sh
kirocrew setup
```

- **Never `pip install kirocrew`.** That is a different project on PyPI.
- The gateway must be running (`kirocrew gateway`, or the desktop app).
  Dashboard: http://localhost:5476
- The person must be signed in to Kiro (dashboard → Settings → Kiro account,
  or `kirocrew kas login`). You never type their password.

## 2. Repo access

```bash
git ls-remote git@github.com:zzfadi/kiroween2026.git v0.6.2
```

- If this fails, their GitHub account needs an invite to the private repo
  and an SSH key on this machine. Only the person can do that.
- **No token or password in the git URL.** Kiro Crew refuses it.

## 3. Install

```bash
kirocrew app install git@github.com:zzfadi/kiroween2026.git --ref v0.6.2 --subdirectory dental-crew
```

- Already installed? Run `kirocrew app uninstall dental-crew` first (keeps
  data). **`--purge-data` deletes data for good** — only if the person asks.
- **Kiro Crew may refuse this from an agent shell** (owner check). Do not
  retry and do not call the HTTP API instead. Give the person the command
  to run in their own Terminal.
- Note the clone folder it prints. Updates and test data use it.

## 4. Trust (person only)

Outside apps stay blocked until trusted. The person opens
dashboard → **Apps** → **Dental Crew**, confirms trust, and makes sure it is
enabled. Without this, the page will not load.

## 5. Check

- `kirocrew app info dental-crew` → version `0.6.2`, enabled.
- http://localhost:5476/apps/dental-crew shows the **Dental** page.
- **It starts empty.** No patients is normal.

## Good to know

- **Sample data:** in the app, About → Settings → *Test data folder* =
  full path to `test-data` inside the clone folder.
- **Models are pinned in the app's agent files.** Nothing to set. Use the
  default `kas` or `kiro` agent backend; on others, model pins may be ignored.
- **Halloween portraits need Pillow** in Kiro Crew's own Python. The app
  ships none. If portraits fail with a Pillow error, install it there.
- **Update:** in the clone folder, `git fetch --tags && git checkout <new tag>`,
  then `kirocrew app update dental-crew`. Old clones are never auto-deleted.
