# dental-crew

A [Kiro Crew](https://kiro.dev/docs/crew/apps/) app that helps a dentist review dental images.

Give it an X-ray or photo, plus any notes or test results. It returns structured
**findings for dentist review** (JSON) and a short summary. It is not a diagnosis tool.

- `dental-crew/`: the app (manifest, agent, skills)
- `docs/CONTRACT.md`: input and output formats
- `test-data/`: public or synthetic sample data only

## Privacy
No real patient data in this repo. Use `private/` locally (git-ignored). The images are
read by the model your Crew agent uses. Check which model that is before using real data.

## Install (local)
```
kirocrew app install ./dental-crew
```

License: MIT
