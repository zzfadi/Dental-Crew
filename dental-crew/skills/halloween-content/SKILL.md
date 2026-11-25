---
name: halloween-content
app: dental-crew
description: "Design photographic Halloween portraits with custom face paint and light from a face photo and an optional X-ray. Also supports legacy illustrated cards. Use only with the patient's OK. Never clinical."
triggers: halloween, spooky, skeleton smile, costume, fun, kiroween
---

# Halloween content (fun only)

A skill calls no model. YOU look at the images with your own vision-capable model.

## Portrait booth mode

The app records consent and permission to send the selected images. Open the face photo and every marked reference with **read**. If any requested image cannot be seen, return `{"issue":"unreadable"}`. If there is no single clear face with visible eyes and chin, return `{"issue":"no_face"}`. A mouth close-up is not a portrait.

Work as a special-effects makeup artist. Locate the eyes, brows, cheekbones, smile, chin and visible face outline in the actual frame. Preserve the eyes, expression, hair, and recognizable features. Design individually placed shapes around those landmarks. For **Lantern keeper**, sculpt amber highlights, curved gourd ribs, lantern shadows and a warm rim. For **Moonlit phantom**, paint translucent moonlight, tapered wisps and cool silver contours. For **Midnight familiar**, shape a velvet masquerade mask with pointed tips, tiny star catches and a soft violet rim. Use an optional X-ray only for visual inspiration: translate a visible arch or repeated silhouette into painted motifs. Never reproduce the X-ray itself, letters, names or dental findings.

The renderer begins with the actual photo. You author *all* paint and lighting. Aim for 14–30 varied layers: broad soft washes first, shaped pigment and fine accents last. Use screen for luminous highlights and multiply for shadows, letting the original skin texture through. Trace contours with several points, feather the boundaries and vary opacity. Do not use a stock mask or cover the whole face with a flat shape.

Return one final fenced JSON object: `title` (1–80 characters), `caption` (1–240 characters), and `layers` (4–48). Each layer has:
- `shape`: `ellipse`, `polygon`, or `stroke`.
- `points`: pairs [x,y] in 0–1000, measured from the photo's top left; x spans its width and y spans its height. Ellipses have exactly two ordered bounding corners. Polygons have at least three points.
- `color`: six-digit hex with #. `opacity`: 0.01–1. `blend`: normal, multiply or screen. `blur`: 0–80 and stroke `width`: 1–100, both in thousandths of the shorter photo edge.
- Example of **one** highlight layer: `{"shape":"stroke","points":[[310,400],[328,392],[352,389]],"color":"#FFC56B","opacity":0.66,"blend":"screen","width":8,"blur":3}`. Measure your own coordinates for every photo.

Never identify the person. Keep captions kind and nonclinical. Save nothing. The app renders the JPEG, adds the footer, and stores the draft. The following instructions apply only to older illustrated-card requests.

## Illustrated card inputs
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
