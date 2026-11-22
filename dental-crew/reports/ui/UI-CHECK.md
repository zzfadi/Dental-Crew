# UI check: dental-crew page

## What I built
One page at `/apps/dental-crew` (sidebar label "Dental"), React, in `dental-crew/ui/`.
- **Cases tab**: one card per analysis JSON (16 now: 15 from `reports/batch/` plus the smoke fixture; a batch result replaces the fixture for the same image). Each card: file name, image type, path, findings (FDI tooth or "General", confidence), follow-ups, the fixed disclaimer. Filter by type.
- **Run analysis**: pick an image, press "Start chat with analyst". It calls the SDK `useChatLauncher().openChat({ agent: 'dental-analyst', autoSend: false, memoryMode: 'incognito', message })`. This opens a new chat with a **draft** message; the user presses send. It needs **no permission** in `app.json` (`openChat` is not gated; only `createChat` needs `permissions.chatLaunch`). Not a stub.
- **Halloween corner tab**: separate tab with its own dark purple/orange look. It lists `reports/halloween/*.md` and `*.svg` (caption, poem, costume idea, credits). Marked "Just for fun. Not dental advice."
- Theme: CSS variables from the dashboard (`--text --border --muted --card --accent --warn`) with fallbacks. Works at 320px (screenshots below).
- No network calls, no `permissions` block added.

## Data path: bundled at build time
`import.meta.glob` pulls the JSON/MD/SVG into `ui/dist/index.mjs`. Why: the data is static files in the repo, so no API, storage grant or backend is needed. Zero permissions, nothing to leak. Cost: new analysis files show only after a rebuild (`npm run build`) and app update. Storage or a backend would only be worth it if the page must show live results without a rebuild.

## Build
```
cd dental-crew/ui && npm install && npm run build   # writes ui/dist/index.mjs (committed)
npx tsc --noEmit -p .                                  # typecheck, passes
```
`react`, `react/jsx-runtime` and `@kirocrew/app-sdk` are external (the dashboard import map supplies them). Checked: `dist/index.mjs` imports only those three.

## app.json diff
```diff
   "skills": [
     "skills/dental-image-analysis",
     "skills/halloween-content"
-  ]
+  ],
+  "ui": {
+    "entry": "dist/index.mjs",
+    "pages": [
+      {
+        "route": "/apps/dental-crew",
+        "label": "Dental",
+        "icon": "Stethoscope"
+      }
+    ]
+  }
```
Route follows the docs (`/apps/<name>`); the installed apps md-notebook and papyrus use `/<name>`. The docs form is used.

## View it
`kirocrew app dev dental-crew` (needs the app installed first). The app is not enabled yet: the owner must click Enable in Apps > Library (third-party apps need a trust grant). Installs from agent shells are refused, so I did not try.
Untested in the real dashboard. See "Skipped".

## Screenshots (static preview with a stub SDK, Chrome headless, 320px iframe)
- `reports/ui/screenshot-cases-320.png`
- `reports/ui/screenshot-halloween-320.png`
- `reports/ui/screenshot-cases-desktop.png` (older: cropped, pill row before a small spacing fix)

## Platform suggestions (not added)
- **Cron**: a nightly batch could re-run the analyst on new images in `test-data/` and write `reports/batch/`. It needs a cron grant and an unattended-approval decision; the UI would still need a rebuild unless data moves to storage or a backend.
- **Artifacts**: useful to save a shareable per-case report. Not needed for this page.
- **Knowledge library**: could index dentist notes. Patient data risk; skip unless synthetic only.

## Skipped
- Not run in the real dashboard (no install/enable from this shell). `agent: 'dental-analyst'` may need an app prefix on the real host. Check once enabled.
- Image thumbnails (images are not bundled; paths only).
- `screenshot-cases-desktop.png` and the 320 shots predate the pill-row spacing fix.
- No unit tests (static display).
