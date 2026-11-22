# Contract

## Input: `test-data/manifest.json`
A JSON array of entries:

| field | type | note |
|---|---|---|
| path | string | relative to `test-data/` (not the repo root) |
| type | `xray` \| `photo` \| `result` \| `note` \| `annotation` | `result` = lab/test result, `note` = dentist note, `annotation` = ground-truth JSON (e.g. DenPAR) |
| source_url | string | where it came from |
| license | string | SPDX id, e.g. `CC0-1.0`, `CC-BY-4.0` |
| author | string | optional credit for CC-BY items |
| synthetic | boolean | true if generated |
| labels | string | optional free-text ground-truth note (e.g. `caries`) |

## Output: one analysis result (JSON Schema, draft 2020-12)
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

`tooth_universal` is optional: the US Universal number for the same tooth as `tooth` (table in `dental-crew/skills/dental-image-analysis/references/fdi.md`), or `null` when `tooth` is `null`. `tooth` (FDI) stays required.

Every output ends with the line: `For dentist review only. Not a diagnosis. Not medical advice.`
Wording: "findings for dentist review", never "diagnosis". Halloween/fun content is never mixed into this output.
