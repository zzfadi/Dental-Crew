---
name: halloween-content
app: dental-crew
description: "Make fun, family-friendly Halloween content from one smile photo and one dental X-ray: a skeleton-smile caption, a short poem or story, a costume idea and an SVG picture. Use only with the patient's OK. Never clinical."
triggers: halloween, spooky, skeleton smile, costume, fun, kiroween
---

# Halloween content (fun only)

A skill calls no model. YOU look at the images with your own vision-capable model.

## Inputs
- One patient photo (smile or intraoral) and one dental X-ray, as file paths.
- A yes from the patient. If the user has not said the patient agreed, ask first: "Only with the patient's OK. Did the patient agree?" Make nothing until yes.

## Steps
1. Look at both images: attached to the message, or opened with the `read` tool by the full paths marked (open). If you cannot see them, stop, return no card, and say so. Do not guess from filenames.
2. Take only fun inspiration: shapes, colors, the "skeleton" look of an X-ray (bright bones on dark), smile width, tooth count as "a full set of spooky piano keys". Nothing else.
3. Write the output (shape below). Use the style file the message marks (open) for tone and banned words.
4. Save nothing to disk. In an app run, return the card as the one json block the message asks for, at the end of your reply.
5. Last line of the file and of your reply, exactly:

`Just for fun. Not dental advice.`

## Output shape (markdown)
- `# <Title>`
- **Caption:** one line, spooky and kind.
- **Poem or story:** 4 to 8 lines.
- **Costume idea:** 2 to 3 lines, easy to make.
- **Picture:** link to the SVG, plus a one-line image prompt for an image tool.
- **Credits:** the two input paths, their sources and licenses (from the message, if it gives them).
- Final line (above).

## Rules
- Fun only, never clinical. No findings, no health claims, no worry about teeth or gums. Do not name or hint at any condition, color "problem", treatment or advice to see a dentist.
- Family-friendly and kind. No gore, no mocking of how a mouth looks.
- Never write real names, IDs or text from the images. Use "our hero" or "the smiler".
- Clinical output and Halloween output never share a file. Do not read dentist notes or results.
- Only with the patient's OK. Say so in the file under the title: `Made with the patient's OK.`
- Keep SVG simple: a viewBox, shapes and text only, no scripts, no external links.
