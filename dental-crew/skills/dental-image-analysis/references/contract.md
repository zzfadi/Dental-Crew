# Output contract (copy)

Copy of the output part of the repo-root `docs/CONTRACT.md`, kept here because the installed app cannot read the repo root. If the two differ, `docs/CONTRACT.md` wins; update this copy.

One analysis result per image, as JSON Schema (draft 2020-12):

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "required": ["image_path", "image_type", "findings", "notes_considered", "follow_ups", "disclaimer"],
  "additionalProperties": false,
  "properties": {
    "image_path": {"type": "string"},
    "image_type": {"enum": ["xray", "photo"]},
    "findings": {"type": "array", "items": {
      "type": "object",
      "required": ["tooth", "finding", "confidence", "location_note"],
      "additionalProperties": false,
      "properties": {
        "tooth": {"type": ["string", "null"], "pattern": "^([1-4][1-8]|[5-8][1-5])$", "description": "FDI number; null if not tooth-specific"},
        "tooth_universal": {"type": ["string", "null"], "pattern": "^([1-9]|[12][0-9]|3[0-2]|[A-T])$", "description": "optional US Universal number for the same tooth; null when tooth is null"},
        "finding": {"type": "string"},
        "confidence": {"enum": ["low", "medium", "high"]},
        "location_note": {"type": "string"}
      }}},
    "notes_considered": {"type": "array", "items": {"type": "string"}, "description": "paths of notes/results read"},
    "follow_ups": {"type": "array", "items": {"type": "string"}},
    "disclaimer": {"const": "For dentist review only. Not a diagnosis. Not medical advice."}
  }
}
```

Notes:
- `image_path`: path of the image as given by the user, relative to the repo root (for test data: `test-data/` + the manifest path).
- `tooth`: FDI number or `null`. Use `null` when the tooth cannot be named with confidence (for example a periapical film with no side marker).
- `tooth_universal`: optional. US Universal number for the same tooth as `tooth` (see `references/fdi.md`), or `null` when `tooth` is `null`. `tooth` (FDI) stays required.
- `notes_considered`: paths of notes or results actually read; empty list if none.
- Every output ends with the line: `For dentist review only. Not a diagnosis. Not medical advice.`
- Wording: "findings for dentist review", never "diagnosis" (except in the disclaimer).
