# dental-crew

A [Kiro Crew](https://kiro.dev/docs/crew/apps/) app that helps a dentist review dental images.

Give it an X-ray or photo, plus any notes or test results. It returns structured
**findings for dentist review** (JSON) and a short summary. It is not a diagnosis tool.

- `dental-crew/`: the app (manifest, agent, skills)
- `docs/CONTRACT.md`: input and output formats
- `test-data/`: public or synthetic sample data only. It keeps its own licenses (CC0 / CC-BY); the MIT license covers code only. CC-BY items need credit when redistributed: see `test-data/MANIFEST.md`

## Privacy
No real patient data in this repo. Use `private/` locally (git-ignored). Images may leave this
machine to the model provider your Crew agent uses. Do not use real patient photos
without consent/approval. Check which model that is before using real data.

## Install (local)
```
kirocrew app install ./dental-crew
```

License: MIT
