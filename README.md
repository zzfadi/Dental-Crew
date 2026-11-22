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
