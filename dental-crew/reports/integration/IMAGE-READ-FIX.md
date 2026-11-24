# Image read fix: dental-crew 0.3.3 (pre-check-0.3.3 finding 1)

Base: main 4c2f3c7. Branch `img-fix`, worktree `/tmp/img-fix`. The version stays 0.3.3. `fixtures/practice.json`, `ui/` and `docs/reviews/` are unchanged, and the rebuilt `ui/dist` is byte-identical. Under `~/.kiro` everything was read only.

## The claim, checked against the transcript

Transcript: `~/.kiro/sessions/b0182a4fd415d061/sess_9d143947-7800-4d33-887c-87e70e827e28/messages.jsonl` (title "Run id: R-14ea699279ce...").

- Line 17, 04:05:08.658Z: `read_file {"path": "test-data/xray/periapical/commons_xray_dental_calculus.jpg"}`. This is the relative path from the "Write the result JSON for image_path" line.
- Line 20, 04:05:08.695Z: `Read File failed  Error reading image: ENOENT: no such file or directory, stat '/Users/fadialzuabi/workplace/kirocrew-workspace/dental-crew-R-14ea699279ce/test-data/xray/periapical/commons_xray_dental_calculus.jpg'`.
- Line 23, 04:05:15Z: the agent then describes findings, with no retry. Its last reply says "analysis is based on the image attached to the message (1463 px wide)".

The failed relative open is confirmed. "Never saw the image" is not confirmed:
- In line 1, the host had turned the full-path line into an attachment. The text reads `Image (xray): [image: commons_xray_dental_calculus.jpg]`, with `images: 1` (`image/jpeg`, 181 KB base64).
- So the only path left in the text was the relative one, and the agent opened that one.

Whatever the agent saw, the prompt asked for a relative open that must fail, and gave no rule for what to do then. That is the app's fault, and 0.3.3's save fix would store the result.

## Fix

| change | file:line |
|---|---|
| `opened()` marks each file to look at as `<label> (open): <full path>`, once. `SEE_RULE` (any prompt with a file): "Look at each file marked (open) above, by its full path: an image may also be attached to this message. Never open a relative path. If an open fails, or you cannot see the image or read the file, save nothing and reply with what failed." | `backend/prompts.py:42-54` |
| Image read: image and paired notes marked (open). The relative path becomes "write image_path as this exact text (a value to copy, not a file to open)". | `backend/prompts.py:64-75` |
| Chart note: `current_result.json` (open). Claim packet: `accepted_result.json` and the plan (open). Halloween: photo and X-ray (open). Post-op: no file, so no rule. | `backend/prompts.py` (`_build`) |
| The skill file, result contract, FDI table and Halloween style file are marked (open) | `backend/prompts.py:22-39` |
| Skills name no relative file any more. Step 1: look at the attached or (open) image; if not seen, save nothing. Halloween no longer says to write files to disk. | `skills/*/SKILL.md` |
| The question guard refuses the `(open)` marker in any spelling (break try) | `backend/routes.py` (`question_ok`) |

The R-14ea699279ce prompt, rebuilt on the fixed code:

```
Run id: R-14ea699279ce. Use the dental-image-analysis skill.
Skill file, read it first and follow it (open): <app>/skills/dental-image-analysis/SKILL.md
Open that file with the read tool. Do not load the skill with load_resource: ...
FDI table (open): <app>/skills/dental-image-analysis/references/fdi.md
Result contract (open): <app>/skills/dental-image-analysis/references/contract.md
Image (xray) (open): <test-data>/xray/periapical/commons_xray_dental_calculus.jpg
Patient: P-011 (synthetic), age 68.
Look at each file marked (open) above, by its full path: ... save nothing and reply with what failed.
In the result JSON, write image_path as this exact text (a value to copy, not a file to open): "test-data/xray/periapical/commons_xray_dental_calculus.jpg".
Call the tool save_analysis ...
```

For comparison, the old prompt (`data/runs/R-14ea699279ce/prompt.txt`) had `Image (xray): <full path>`, then `Write the result JSON for image_path "test-data/..."`, and no rule for a failed open.

## Tests (`TestFilesToOpen`)

- The repro on P-011 / IMG-014.
- Panoramic P-001 / IMG-001, which carries its paired plan note; an intraoral image on P-006; the photo P-002 / IMG-003.
- Halloween with photo IMG-003 plus X-ray IMG-002; the chart note's `current_result.json`; the claim's `accepted_result.json` plus plan; post-op with no file.

For each prompt, the test checks:
- every (open) path is absolute, is a real file, and appears once;
- the rule is present whenever a file is;
- every `test-data/` text is labelled a value to copy.

`test_skills_name_no_relative_file` checks that no SKILL.md holds `references/`, `test-data/`, `reports/`, `dental-crew/` or `.svg`. `TestQuestionGuard` adds 3 `(open)` inputs, all refused with 400.

| check | result |
|---|---|
| Backend tests, worktree | `Ran 60 tests` / `OK` |
| Backend tests, full `git archive` copy | `Ran 60 tests` / `OK` |
| `_validate_source_path` on an app-only archive copy | `[]`, 0 errors |
| build; `ui/dist` | unchanged |
| `shoot.mjs` / `live.mjs` | 43/43 / 11/11 |

## Break try

A fresh subagent saw only the diff, `prompts.py` and the skills. It built prompts for IMG-001 to IMG-029, CL-001, M-006 and Halloween:
- the first line, the absolute (open) paths, naming each file once, and the rule all held;
- all path-carrying questions were refused.

It found 2 breaks, both fixed and tested:
1. The question `Image (open): hosts` passed `question_ok`. The marker is now refused.
2. The skills sent the agent to relative files (`references/fdi.md`, `style.md`, the claim contract, `test-data/MANIFEST.md`, `reports/batch/SUMMARY.md`). They are now (open) lines or removed from the skills. The Halloween "save .md/.svg" step was removed too.

## Can a model still save findings without seeing the image?

Yes. Only the prompt text, `SEE_RULE` and SKILL.md step 1 ask it to stop. `save_analysis` cannot tell whether the model saw the image: the result contract has no field for it, and the tool sees only the JSON. Only a check of the run's transcript can catch it. The live judge must look for an attached image or a successful image `read_file` in each run.

## Skipped

- No live run.
- No server-side proof that the image was seen; the contract is fixed and the transcript cannot be read from the app.
- No test of how the host turns image lines into attachments; this rests on the R-14ea699279ce transcript only.
