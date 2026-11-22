import { useState } from "react";
import { useChatLauncher } from "@kirocrew/app-sdk";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var age_12_1_default = {
	image_path: "test-data/xray/panoramic/age_12_1.jpg",
	image_type: "xray",
	findings: [
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Late mixed dentition: permanent canines and premolars erupting, some primary molars still present",
			"confidence": "low",
			"location_note": "Both arches"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Second molar crowns present, not clearly erupted; dental stage looks like about 11 to 13 years",
			"confidence": "low",
			"location_note": "Posterior arches"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Image too small to judge caries, restorations or bone",
			"confidence": "low",
			"location_note": "Whole image; 400x187 px"
		}
	],
	notes_considered: [],
	follow_ups: [
		"Higher resolution image needed for tooth-level review",
		"Dentist to confirm dental age",
		"Image is 400 px wide (under 800 px): all confidence capped at low"
	],
	disclaimer: "For dentist review only. Not a diagnosis. Not medical advice."
};
var age_15_1_default = {
	image_path: "test-data/xray/panoramic/age_15_1.jpg",
	image_type: "xray",
	findings: [
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Permanent dentition with second molars erupted; no primary teeth seen",
			"confidence": "low",
			"location_note": "Both arches"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Small third molar crowns or buds possible in upper and lower posterior regions; dental stage looks like about 14 to 16 years",
			"confidence": "low",
			"location_note": "Posterior arches"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Image too small to judge caries, restorations or bone",
			"confidence": "low",
			"location_note": "Whole image; 400x187 px"
		}
	],
	notes_considered: [],
	follow_ups: [
		"Higher resolution image needed for tooth-level review",
		"Dentist to confirm dental age",
		"Image is 400 px wide (under 800 px): all confidence capped at low"
	],
	disclaimer: "For dentist review only. Not a diagnosis. Not medical advice."
};
var age_18_1_default = {
	image_path: "test-data/xray/panoramic/age_18_1.jpg",
	image_type: "xray",
	findings: [
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Full permanent dentition including second molars",
			"confidence": "low",
			"location_note": "Both arches"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Third molars visible with crowns formed and roots incomplete or partly formed; dental stage looks like about 16 to 19 years",
			"confidence": "low",
			"location_note": "Posterior arches"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Image too small to judge caries, restorations or bone",
			"confidence": "low",
			"location_note": "Whole image; 400x186 px"
		}
	],
	notes_considered: [],
	follow_ups: [
		"Higher resolution image needed for tooth-level review",
		"Dentist to confirm dental age",
		"Image is 400 px wide (under 800 px): all confidence capped at low"
	],
	disclaimer: "For dentist review only. Not a diagnosis. Not medical advice."
};
var age_9_5_default = {
	image_path: "test-data/xray/panoramic/age_9_5.jpg",
	image_type: "xray",
	findings: [
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Mixed dentition: primary and permanent teeth both present, many permanent crowns still unerupted",
			"confidence": "low",
			"location_note": "Both arches"
		},
		{
			"tooth": "16",
			"tooth_universal": "3",
			"finding": "Permanent first molars appear erupted or erupting",
			"confidence": "low",
			"location_note": "Upper and lower first molar regions"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "No obvious second molar or third molar crown seen; dental stage looks like about 8 to 10 years",
			"confidence": "low",
			"location_note": "Posterior arches; image only 400x187 px"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Image too small to judge caries, restorations or bone",
			"confidence": "low",
			"location_note": "Whole image"
		}
	],
	notes_considered: [],
	follow_ups: [
		"Higher resolution image needed for any tooth-level review",
		"Dentist to confirm dental age from tooth stages",
		"Image is 400 px wide (under 800 px): all confidence capped at low"
	],
	disclaimer: "For dentist review only. Not a diagnosis. Not medical advice."
};
var commons_basic_panoramic_radiograph_default = {
	image_path: "test-data/xray/panoramic/commons_basic_panoramic_radiograph.jpg",
	image_type: "xray",
	findings: [
		{
			"tooth": "18",
			"tooth_universal": "1",
			"finding": "Third molar high in position, crown tilted",
			"confidence": "medium",
			"location_note": "Upper right posterior"
		},
		{
			"tooth": "28",
			"tooth_universal": "16",
			"finding": "Third molar high in position, crown tilted",
			"confidence": "medium",
			"location_note": "Upper left posterior"
		},
		{
			"tooth": "48",
			"tooth_universal": "32",
			"finding": "Third molar tilted forward (mesial) against the second molar, partly impacted look",
			"confidence": "medium",
			"location_note": "Lower right posterior"
		},
		{
			"tooth": "38",
			"tooth_universal": "17",
			"finding": "Third molar tilted forward against the second molar, partly impacted look",
			"confidence": "medium",
			"location_note": "Lower left posterior"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Full adult set of other teeth present; no obvious large restorations, implants or periapical dark areas",
			"confidence": "low",
			"location_note": "Whole image"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Small metal-dense object near lower incisors at midline, may be a bite block or other artifact",
			"confidence": "low",
			"location_note": "Lower anterior, midline"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Bone height looks even; no obvious generalized bone loss",
			"confidence": "low",
			"location_note": "Both arches"
		}
	],
	notes_considered: ["test-data/note/synthetic_treatment_plan_001.md"],
	follow_ups: ["Dentist to review third molar position and risk to second molars", "Compare with the treatment plan: plan lists 18 impacted, 11 crown and 24 amalgam; this image shows 18 but no clear crown on 11 or amalgam on 24, so the note may belong to another patient or be out of date"],
	disclaimer: "For dentist review only. Not a diagnosis. Not medical advice."
};
var commons_gingivitis_default = {
	image_path: "test-data/photo/commons_gingivitis.jpg",
	image_type: "photo",
	findings: [
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Yellow-brown stain or plaque on the front surfaces of the lower front teeth",
			"confidence": "high",
			"location_note": "Lower incisors, left half of photo"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Red gum edge at one lower tooth, with possible gum recession",
			"confidence": "medium",
			"location_note": "Lower gum, left"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Upper front teeth look smooth and even, may be crowns or veneers",
			"confidence": "low",
			"location_note": "Upper front teeth"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Photo is close and glare shows on wet teeth; colour may be off",
			"confidence": "low",
			"location_note": "Whole photo"
		}
	],
	notes_considered: [],
	follow_ups: ["Dentist to check gums with probing", "Dentist to consider cleaning and home care advice"],
	disclaimer: "For dentist review only. Not a diagnosis. Not medical advice."
};
var commons_gingivitis_after_default = {
	image_path: "test-data/photo/commons_gingivitis_after.jpg",
	image_type: "photo",
	findings: [
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Gum edge looks pale pink and tight; no clear plaque line",
			"confidence": "medium",
			"location_note": "Front teeth, upper and lower"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Slight redness may remain at the upper gum edge",
			"confidence": "low",
			"location_note": "Upper front gums"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Crowding of the lower front teeth and a small dark gap between upper centrals",
			"confidence": "medium",
			"location_note": "Front teeth"
		}
	],
	notes_considered: [],
	follow_ups: ["Dentist to compare with the before photo and check gums with probing"],
	disclaimer: "For dentist review only. Not a diagnosis. Not medical advice."
};
var commons_gingivitis_before_default = {
	image_path: "test-data/photo/commons_gingivitis_before.jpg",
	image_type: "photo",
	findings: [
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Red and puffy gum edge around the front teeth",
			"confidence": "high",
			"location_note": "Upper and lower front gums"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Yellow plaque or calculus line at the gum edge of lower front teeth",
			"confidence": "high",
			"location_note": "Lower incisors"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Yellow-grey deposit at the gum edge of one upper central incisor",
			"confidence": "medium",
			"location_note": "Upper centre-right"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Mild crowding of the front teeth",
			"confidence": "medium",
			"location_note": "Upper and lower front"
		}
	],
	notes_considered: [],
	follow_ups: ["Dentist to check gums with probing", "Cleaning and home care review"],
	disclaimer: "For dentist review only. Not a diagnosis. Not medical advice."
};
var commons_intraoral_mesiodens_default = {
	image_path: "test-data/photo/commons_intraoral_mesiodens.jpg",
	image_type: "photo",
	findings: [
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Small cone-shaped extra tooth between the upper central incisors",
			"confidence": "low",
			"location_note": "Upper midline"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Upper front teeth look crowded or turned",
			"confidence": "low",
			"location_note": "Upper front teeth"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Gum looks pink; no clear redness at this size",
			"confidence": "low",
			"location_note": "Whole photo; 600x322 px"
		}
	],
	notes_considered: [],
	follow_ups: [
		"Dentist to confirm the extra tooth with an X-ray",
		"Dentist to plan next steps",
		"Image is 600 px wide (under 800 px): all confidence capped at low"
	],
	disclaimer: "For dentist review only. Not a diagnosis. Not medical advice."
};
var commons_periapical_hyperdense_lesions_1_default = {
	image_path: "test-data/xray/periapical/commons_periapical_hyperdense_lesions_1.jpg",
	image_type: "xray",
	findings: [
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Picture is a 9-panel figure (A to I) mixing X-ray views and cross-section scans, not one film",
			"confidence": "high",
			"location_note": "Whole image"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Bright or mixed-density areas in the jaw bone near lower molar roots",
			"confidence": "medium",
			"location_note": "Panels D, F, H"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Dark space around the root end of a lower molar next to the dense area",
			"confidence": "low",
			"location_note": "Panel F"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Raised thin bone line over upper molar roots, near the sinus floor",
			"confidence": "low",
			"location_note": "Panels A to C"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Root canal filling in at least one molar",
			"confidence": "medium",
			"location_note": "Panels A and E"
		}
	],
	notes_considered: [],
	follow_ups: ["Dentist to read each panel with the original paper text", "Do not treat this as a single patient image"],
	disclaimer: "For dentist review only. Not a diagnosis. Not medical advice."
};
var commons_xray_dental_calculus_default = {
	image_path: "test-data/xray/periapical/commons_xray_dental_calculus.jpg",
	image_type: "xray",
	findings: [
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Long very bright metal band over the crowns, looks like a joined crown or bridge or splint",
			"confidence": "medium",
			"location_note": "Top of the film, all teeth"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Dark wedge-shaped bone loss next to several teeth, mainly near the neck",
			"confidence": "medium",
			"location_note": "Spaces between teeth; left, middle and right"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Small bright spur-like deposits at the tooth necks, may be calculus",
			"confidence": "low",
			"location_note": "Between the middle teeth"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Bone looks lower than the crown necks on most teeth",
			"confidence": "medium",
			"location_note": "Whole film"
		}
	],
	notes_considered: [],
	follow_ups: ["Dentist to check gum health with probing", "Dentist to review the joined restoration edges"],
	disclaimer: "For dentist review only. Not a diagnosis. Not medical advice."
};
var denpar_test_1000_default = {
	image_path: "test-data/xray/periapical/denpar_test_1000.jpg",
	image_type: "xray",
	findings: [
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Two upper front teeth (central incisors) with long roots; bone level looks near the neck of the teeth, no clear bone loss",
			"confidence": "low",
			"location_note": "Image centre; side of the mouth not certain"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Palatal pit or cingulum shape on the crowns, normal anatomy possible",
			"confidence": "low",
			"location_note": "Crown of both front teeth"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Round dark spot above the teeth, probably the incisive canal opening",
			"confidence": "low",
			"location_note": "Upper centre"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Tooth at the left edge cut off by the film",
			"confidence": "low",
			"location_note": "Left edge"
		}
	],
	notes_considered: [],
	follow_ups: ["Dentist to confirm tooth numbers; film orientation not marked", "Image is 749 px wide (under 800 px): all confidence capped at low"],
	disclaimer: "For dentist review only. Not a diagnosis. Not medical advice."
};
var denpar_test_1007_default = {
	image_path: "test-data/xray/periapical/denpar_test_1007.jpg",
	image_type: "xray",
	findings: [
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Marked bone loss between upper front teeth; bone looks far from the crown neck, roughly half of the root length or more",
			"confidence": "medium",
			"location_note": "Interdental areas between the central incisors and neighbours"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Dark gap between the two central incisor roots, looks like wide space or bone loss",
			"confidence": "medium",
			"location_note": "Midline"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Overlap or tilted tooth at the left edge with bright filling-like areas",
			"confidence": "low",
			"location_note": "Left edge"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Small bright calculus-like spots on the right side near the neck of a tooth",
			"confidence": "low",
			"location_note": "Right side, upper third of film"
		}
	],
	notes_considered: [],
	follow_ups: ["Dentist to check bone loss with probing and full-mouth series", "Dentist to confirm tooth numbers"],
	disclaimer: "For dentist review only. Not a diagnosis. Not medical advice."
};
var denpar_test_1027_default = {
	image_path: "test-data/xray/periapical/denpar_test_1027.jpg",
	image_type: "xray",
	findings: [
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Root canal filling in a lower molar with two filled roots",
			"confidence": "high",
			"location_note": "Second tooth from the left"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Dark area around the end of the filled root of the same molar region, may be bone loss or a periapical area",
			"confidence": "low",
			"location_note": "Middle of the film"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Large bright filling on the crown of the right lower molar",
			"confidence": "high",
			"location_note": "Right side"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Bone looks a bit lower between teeth in the middle, with a possible vertical defect",
			"confidence": "medium",
			"location_note": "Between middle and right tooth"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Bright filling-like material inside the crown of the middle tooth",
			"confidence": "medium",
			"location_note": "Middle tooth"
		}
	],
	notes_considered: [],
	follow_ups: ["Dentist to check root canal quality and healing", "Dentist to check bone defect with probing"],
	disclaimer: "For dentist review only. Not a diagnosis. Not medical advice."
};
var denpar_test_1036_default = {
	image_path: "test-data/xray/periapical/denpar_test_1036.jpg",
	image_type: "xray",
	findings: [
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Root canal filling in a lower molar, roots filled close to the end",
			"confidence": "high",
			"location_note": "Second tooth from the left"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Fully formed lower molars with open spaces between roots; bone level looks near the crown necks, no clear bone loss",
			"confidence": "medium",
			"location_note": "Whole film"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Broken or dark spot in the crown of the right-most tooth, may be decay or a restoration",
			"confidence": "low",
			"location_note": "Right side"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Wire-like bright line near the crown of the filled tooth, may be a file piece or artifact",
			"confidence": "low",
			"location_note": "Upper middle"
		}
	],
	notes_considered: [],
	follow_ups: ["Dentist to review the root canal filling", "Dentist to check the right-most tooth crown"],
	disclaimer: "For dentist review only. Not a diagnosis. Not medical advice."
};
var smoke_result_default = {
	image_path: "dental-crew/reports/fixtures/basic-panoramic-radiograph.jpg",
	image_type: "xray",
	findings: [
		{
			"tooth": "18",
			"tooth_universal": "1",
			"finding": "Third molar sits high and tilted, crown appears not fully erupted",
			"confidence": "medium",
			"location_note": "Upper left of image (patient's right), above the second molar"
		},
		{
			"tooth": "28",
			"tooth_universal": "16",
			"finding": "Third molar sits high, crown appears not fully erupted",
			"confidence": "medium",
			"location_note": "Upper right of image (patient's left)"
		},
		{
			"tooth": "48",
			"tooth_universal": "32",
			"finding": "Third molar tilted toward the second molar, possible impaction",
			"confidence": "medium",
			"location_note": "Lower left of image (patient's right), near the mandibular angle"
		},
		{
			"tooth": "38",
			"tooth_universal": "17",
			"finding": "Third molar tilted toward the second molar, possible impaction",
			"confidence": "medium",
			"location_note": "Lower right of image (patient's left)"
		},
		{
			"tooth": null,
			"tooth_universal": null,
			"finding": "Full adult set of teeth visible. No obvious restorations, implants or large dark lesions seen at this resolution",
			"confidence": "low",
			"location_note": "Whole arch; image is 1280x623 so small lesions may be missed"
		}
	],
	notes_considered: [],
	follow_ups: ["Dentist to assess the four third molars for impaction and need for removal", "Check for small caries and bone level on bitewing or periapical films"],
	disclaimer: "For dentist review only. Not a diagnosis. Not medical advice."
};
// ../reports/halloween/SAMPLES.md?raw
var SAMPLES_default = "# Halloween samples\n\nFun only. Each sample used one photo and one X-ray from `test-data/` (see `test-data/MANIFEST.md`). Public images, made as if the patient agreed.\n\n| Sample | Photo (license) | X-ray (license) |\n|---|---|---|\n| [Skeleton Smile](skeleton-smile.md) ([svg](skeleton-smile.svg)) | `test-data/photo/commons_gingivitis_after.jpg` (CC0-1.0) | `test-data/xray/panoramic/commons_basic_panoramic_radiograph.jpg` (CC-BY-3.0, Coronation Dental Specialty Group) |\n| [Tiny Monster Mix](tiny-monster-mix.md) ([svg](tiny-monster-mix.svg)) | `test-data/photo/commons_intraoral_mesiodens.jpg` (CC-BY-4.0, Singh, Sharma, Sharma) | `test-data/xray/panoramic/age_12_1.jpg` (CC-BY-4.0, Zenodo 16745408) |\n| [Candy Corn Grin](candy-corn-grin.md) ([svg](candy-corn-grin.svg)) | `test-data/photo/commons_gingivitis.jpg` (CC0-1.0) | `test-data/xray/periapical/denpar_test_1000.jpg` (CC-BY-4.0, Zenodo 16645076) |\n\nJust for fun. Not dental advice.\n";
// ../reports/halloween/candy-corn-grin.md?raw
var candy_corn_grin_default$1 = "# Candy Corn Grin\n\nMade with the patient's OK.\n\n**Caption:** \"White at the top, gold at the bottom. A smile as sweet as candy corn.\"\n\n**Poem:**\nCandy corn stripes, gold and white,\nshine in the glow of the pumpkin light.\nThe X-ray shows a ghostly show,\ntall pale shapes in a silver glow.\nTrick or treat, take a bow,\nwhat a grin you're wearing now!\n\n**Costume idea:** A candy corn outfit: a felt cone hat in white, orange and yellow stripes, with a matching tutu or tunic. Add silver face paint with a few \"ghost bones\" lines.\n\n**Picture:** [candy-corn-grin.svg](candy-corn-grin.svg)\nImage prompt: \"Smiling candy corn character with striped white, orange and yellow body, silver ghost glow, Halloween night, cute sticker style.\"\n\n**Credits:**\n- Photo: `test-data/photo/commons_gingivitis.jpg`, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Gingivitis.jpg), CC0-1.0.\n- X-ray: `test-data/xray/periapical/denpar_test_1000.jpg`, \"DenPAR: Annotated Intra-Oral Periapical Radiographs Dataset\", Rasnayaka, Sumudu; Bandara, Dhanushka Leuke; Jayasundara, Amali; Jayasinghe, Ruwan; Wimalasiri, Chathura; Rathnayake, Piumal; Wijerathne, Shamod; Ragel, Roshan; Thambawita, Vajira; Nawinne, Isuru. 2024. [Zenodo record 16645076](https://zenodo.org/records/16645076). [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Subset used.\n\nJust for fun. Not dental advice.\n";
// ../reports/halloween/skeleton-smile.md?raw
var skeleton_smile_default$1 = "# Skeleton Smile\n\nMade with the patient's OK.\n\n**Caption:** \"Bones by moonlight, grin by sunlight. This smile is ready for the party.\"\n\n**Poem:**\nUnder the pumpkin moon so bright,\na skeleton waves, \"Good night, good night!\"\nIts piano keys, all in a row,\nplay a spooky tune for the show.\nIts smile is wide, its laugh is loud,\nthe brightest star in the ghostly crowd.\n\n**Costume idea:** A full skeleton suit in white on black. Paint a wide piano-key grin on the mask. Add a tiny top hat and a bat bow tie.\n\n**Picture:** [skeleton-smile.svg](skeleton-smile.svg)\nImage prompt: \"Friendly cartoon skeleton with a wide bright grin, big yellow moon, purple night sky, bats, cute and not scary, storybook style.\"\n\n**Credits:**\n- Photo: `test-data/photo/commons_gingivitis_after.jpg`, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Gingivitis-after.JPG), CC0-1.0.\n- X-ray: `test-data/xray/panoramic/commons_basic_panoramic_radiograph.jpg`, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Basic_panoramic_radiograph.jpg), \"Basic panoramic radiograph\", Coronation Dental Specialty Group. [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).\n\nJust for fun. Not dental advice.\n";
// ../reports/halloween/tiny-monster-mix.md?raw
var tiny_monster_mix_default$1 = "# Tiny Monster Mix\n\nMade with the patient's OK.\n\n**Caption:** \"Every little monster has a one-of-a-kind grin. This one is the star of the night.\"\n\n**Story:** In the town of Boo-Hollow, a tiny monster practiced its big grin in a mirror. Each tooth had its own funny shape, like a crew of sleepy elves lined up for a parade. On Halloween night, the grin lit up the street. The ghosts clapped, the bats cheered, and everyone got extra candy.\n\n**Costume idea:** A friendly green monster with fuzzy ears. Cut a big felt grin with mismatched white \"teeth\" and let the kid pick the funniest shapes. Add a candy bucket shaped like a pumpkin.\n\n**Picture:** [tiny-monster-mix.svg](tiny-monster-mix.svg)\nImage prompt: \"Cute green monster kid with a big happy grin, mismatched fun teeth, Halloween street at night, warm lanterns, picture-book style.\"\n\n**Credits:**\n- Photo: `test-data/photo/commons_intraoral_mesiodens.jpg`, \"Intraoral photograph showing conical mesiodens\", Singh, Sharma, Sharma. [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Intraoral-photograph-showing-conical-mesiodens.jpg). [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).\n- X-ray: `test-data/xray/panoramic/age_12_1.jpg`, \"Panoramic Dental X-rays for Age Estimation\", saher, duaa; Saadoon, Bashar. 2025. [Zenodo record 16745408](https://zenodo.org/records/16745408). [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Subset used.\n\nJust for fun. Not dental advice.\n";
// ../reports/halloween/candy-corn-grin.svg?raw
var candy_corn_grin_default = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 300\" role=\"img\" aria-label=\"Candy corn grin under a moon\">\n<rect width=\"400\" height=\"300\" fill=\"#1b1030\"/>\n<circle cx=\"320\" cy=\"60\" r=\"34\" fill=\"#ffcc80\"/><circle cx=\"332\" cy=\"52\" r=\"30\" fill=\"#1b1030\"/>\n<path d=\"M30 70 l14 -12 l14 12 l14 -12 l14 12 l-14 8 l-14 -8 l-14 8z\" fill=\"#3a2a5c\"/>\n<path d=\"M60 230 Q200 120 340 230 Q200 280 60 230Z\" fill=\"#f4efe3\" stroke=\"#ff7043\" stroke-width=\"4\"/>\n<g fill=\"#fffaf0\" stroke=\"#ff7043\" stroke-width=\"2\">\n<rect x=\"100\" y=\"205\" width=\"24\" height=\"34\" rx=\"6\"/><rect x=\"128\" y=\"200\" width=\"24\" height=\"40\" rx=\"6\"/>\n<rect x=\"156\" y=\"197\" width=\"24\" height=\"42\" rx=\"6\"/><rect x=\"184\" y=\"195\" width=\"24\" height=\"44\" rx=\"6\"/>\n<rect x=\"212\" y=\"195\" width=\"24\" height=\"44\" rx=\"6\"/><rect x=\"240\" y=\"197\" width=\"24\" height=\"42\" rx=\"6\"/>\n<rect x=\"268\" y=\"200\" width=\"24\" height=\"40\" rx=\"6\"/></g>\n<circle cx=\"150\" cy=\"170\" r=\"9\" fill=\"#1b1030\"/><circle cx=\"250\" cy=\"170\" r=\"9\" fill=\"#1b1030\"/>\n<text x=\"200\" y=\"280\" font-family=\"sans-serif\" font-size=\"16\" fill=\"#ff7043\" text-anchor=\"middle\">Candy Corn Grin</text>\n</svg>\n";
// ../reports/halloween/skeleton-smile.svg?raw
var skeleton_smile_default = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 300\" role=\"img\" aria-label=\"Skeleton smile under a moon\">\n<rect width=\"400\" height=\"300\" fill=\"#1b1030\"/>\n<circle cx=\"320\" cy=\"60\" r=\"34\" fill=\"#ffd54f\"/><circle cx=\"332\" cy=\"52\" r=\"30\" fill=\"#1b1030\"/>\n<path d=\"M30 70 l14 -12 l14 12 l14 -12 l14 12 l-14 8 l-14 -8 l-14 8z\" fill=\"#3a2a5c\"/>\n<path d=\"M60 230 Q200 120 340 230 Q200 280 60 230Z\" fill=\"#f4efe3\" stroke=\"#ff9800\" stroke-width=\"4\"/>\n<g fill=\"#fffaf0\" stroke=\"#ff9800\" stroke-width=\"2\">\n<rect x=\"100\" y=\"205\" width=\"24\" height=\"34\" rx=\"6\"/><rect x=\"128\" y=\"200\" width=\"24\" height=\"40\" rx=\"6\"/>\n<rect x=\"156\" y=\"197\" width=\"24\" height=\"42\" rx=\"6\"/><rect x=\"184\" y=\"195\" width=\"24\" height=\"44\" rx=\"6\"/>\n<rect x=\"212\" y=\"195\" width=\"24\" height=\"44\" rx=\"6\"/><rect x=\"240\" y=\"197\" width=\"24\" height=\"42\" rx=\"6\"/>\n<rect x=\"268\" y=\"200\" width=\"24\" height=\"40\" rx=\"6\"/></g>\n<circle cx=\"150\" cy=\"170\" r=\"9\" fill=\"#1b1030\"/><circle cx=\"250\" cy=\"170\" r=\"9\" fill=\"#1b1030\"/>\n<text x=\"200\" y=\"280\" font-family=\"sans-serif\" font-size=\"16\" fill=\"#ff9800\" text-anchor=\"middle\">Skeleton Smile</text>\n</svg>\n";
// ../reports/halloween/tiny-monster-mix.svg?raw
var tiny_monster_mix_default = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 300\" role=\"img\" aria-label=\"Cheerful monster grin under a moon\">\n<rect width=\"400\" height=\"300\" fill=\"#1b1030\"/>\n<circle cx=\"320\" cy=\"60\" r=\"34\" fill=\"#b2ff59\"/><circle cx=\"332\" cy=\"52\" r=\"30\" fill=\"#1b1030\"/>\n<path d=\"M30 70 l14 -12 l14 12 l14 -12 l14 12 l-14 8 l-14 -8 l-14 8z\" fill=\"#3a2a5c\"/>\n<path d=\"M60 230 Q200 120 340 230 Q200 280 60 230Z\" fill=\"#f4efe3\" stroke=\"#76ff03\" stroke-width=\"4\"/>\n<g fill=\"#fffaf0\" stroke=\"#76ff03\" stroke-width=\"2\">\n<rect x=\"100\" y=\"205\" width=\"24\" height=\"34\" rx=\"6\"/><rect x=\"128\" y=\"200\" width=\"24\" height=\"40\" rx=\"6\"/>\n<rect x=\"156\" y=\"197\" width=\"24\" height=\"42\" rx=\"6\"/><rect x=\"184\" y=\"195\" width=\"24\" height=\"44\" rx=\"6\"/>\n<rect x=\"212\" y=\"195\" width=\"24\" height=\"44\" rx=\"6\"/><rect x=\"240\" y=\"197\" width=\"24\" height=\"42\" rx=\"6\"/>\n<rect x=\"268\" y=\"200\" width=\"24\" height=\"40\" rx=\"6\"/></g>\n<circle cx=\"150\" cy=\"170\" r=\"9\" fill=\"#1b1030\"/><circle cx=\"250\" cy=\"170\" r=\"9\" fill=\"#1b1030\"/>\n<text x=\"200\" y=\"280\" font-family=\"sans-serif\" font-size=\"16\" fill=\"#76ff03\" text-anchor=\"middle\">Tiny Monster Mix</text>\n</svg>\n";
// src/data.ts
function toothLabel(f) {
	if (!f.tooth) return "General";
	return f.tooth_universal ? `#${f.tooth_universal} (FDI ${f.tooth})` : `FDI ${f.tooth}`;
}
var DISCLAIMER = "For dentist review only. Not a diagnosis. Not medical advice.";
var batch = /* #__PURE__ */ Object.assign({
	"../../reports/batch/age_12_1.json": age_12_1_default,
	"../../reports/batch/age_15_1.json": age_15_1_default,
	"../../reports/batch/age_18_1.json": age_18_1_default,
	"../../reports/batch/age_9_5.json": age_9_5_default,
	"../../reports/batch/commons_basic_panoramic_radiograph.json": commons_basic_panoramic_radiograph_default,
	"../../reports/batch/commons_gingivitis.json": commons_gingivitis_default,
	"../../reports/batch/commons_gingivitis_after.json": commons_gingivitis_after_default,
	"../../reports/batch/commons_gingivitis_before.json": commons_gingivitis_before_default,
	"../../reports/batch/commons_intraoral_mesiodens.json": commons_intraoral_mesiodens_default,
	"../../reports/batch/commons_periapical_hyperdense_lesions_1.json": commons_periapical_hyperdense_lesions_1_default,
	"../../reports/batch/commons_xray_dental_calculus.json": commons_xray_dental_calculus_default,
	"../../reports/batch/denpar_test_1000.json": denpar_test_1000_default,
	"../../reports/batch/denpar_test_1007.json": denpar_test_1007_default,
	"../../reports/batch/denpar_test_1027.json": denpar_test_1027_default,
	"../../reports/batch/denpar_test_1036.json": denpar_test_1036_default
});
var fixtures = /* #__PURE__ */ Object.assign({ "../../reports/fixtures/smoke-result.json": smoke_result_default });
var byImage = /* @__PURE__ */ new Map();
for (const r of [...Object.values(fixtures), ...Object.values(batch)]) byImage.set(r.image_path.replace(/^dental-crew\/reports\/fixtures\//, "fixture/"), r);
var cases = [...byImage.values()].sort((a, b) => a.image_path.localeCompare(b.image_path));
var md = /* #__PURE__ */ Object.assign({
	"../../reports/halloween/SAMPLES.md": SAMPLES_default,
	"../../reports/halloween/candy-corn-grin.md": candy_corn_grin_default$1,
	"../../reports/halloween/skeleton-smile.md": skeleton_smile_default$1,
	"../../reports/halloween/tiny-monster-mix.md": tiny_monster_mix_default$1
});
var svg = /* #__PURE__ */ Object.assign({
	"../../reports/halloween/candy-corn-grin.svg": candy_corn_grin_default,
	"../../reports/halloween/skeleton-smile.svg": skeleton_smile_default,
	"../../reports/halloween/tiny-monster-mix.svg": tiny_monster_mix_default
});
function parse(id, src) {
	const title = (src.match(/^#\s+(.+)$/m)?.[1] ?? id).trim();
	const fields = [];
	for (const m of src.matchAll(/\*\*([^*]+?):\*\*\s*([\s\S]*?)(?=\n\*\*[^*]+?:\*\*|$)/g)) {
		if (m[1] === "Picture") continue;
		fields.push({
			label: m[1],
			text: m[2].replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/`/g, "").trim()
		});
	}
	return {
		id,
		title,
		fields,
		svg: Object.entries(svg).find(([p]) => p.endsWith(`/${id}.svg`))?.[1] ?? ""
	};
}
var samples = Object.entries(md).filter(([p]) => !p.endsWith("SAMPLES.md")).map(([p, s]) => parse(p.split("/").pop().replace(".md", ""), s));
// src/styles.ts
var CSS = `
.dc-root{--b:var(--border,#8884);--t:var(--text,inherit);--m:var(--muted,#888);--a:var(--accent,#4f8cff);--c:var(--card,#8881);--w:var(--warn,#c77d00);
 color:var(--t);font-family:var(--font-body,inherit);padding:12px;max-width:760px;margin:0 auto;overflow-y:auto;height:100%;box-sizing:border-box;font-size:14px}
.dc-root *{box-sizing:border-box}
.dc-h{margin:0 0 8px;font-size:18px}
.dc-tabs{display:flex;gap:4px;border-bottom:1px solid var(--b);margin-bottom:10px}
.dc-tabs button{background:none;border:0;border-bottom:2px solid transparent;color:var(--m);padding:8px 10px;cursor:pointer;font:inherit}
.dc-tabs button.on{color:var(--t);border-color:var(--a)}
.dc-card{border:1px solid var(--b);background:var(--c);border-radius:8px;padding:10px;margin:8px 0;display:flex;flex-direction:column;gap:6px;min-width:0}
.dc-row{display:flex;gap:6px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.dc-title{margin:0;font-size:14px;overflow-wrap:anywhere}
.dc-path,.dc-muted{color:var(--m);font-size:12px;overflow-wrap:anywhere}
.dc-chip,.dc-conf{font-size:11px;border:1px solid var(--b);border-radius:10px;padding:0 6px}
.dc-medium{color:var(--w)}.dc-high{color:var(--a)}
.dc-tooth{font-family:var(--mono,monospace);font-size:12px}
.dc-list,.dc-plain{margin:0;padding-left:0;list-style:none;display:flex;flex-direction:column;gap:6px}
.dc-plain{padding-left:16px;list-style:disc}
.dc-label{font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--m)}
.dc-warn{border-left:3px solid var(--w);padding:4px 8px;margin:6px 0 0;font-size:12px;overflow-wrap:anywhere}
.dc-btn,.dc-pill,.dc-input{font:inherit;border:1px solid var(--b);background:none;color:var(--t);border-radius:6px;padding:6px 10px;cursor:pointer;min-height:36px;max-width:100%}
.dc-primary{background:var(--a);color:#fff;border-color:var(--a)}
.dc-pills{display:flex;gap:6px;flex-wrap:wrap}.dc-pill{border-radius:16px;min-height:30px;padding:2px 10px}.dc-pill.on{border-color:var(--a);color:var(--a)}
.dc-input{width:100%}
.dc-root.is-hw{background:linear-gradient(#2a1650,#1b1030);color:#fff3e0;--m:#d9c7ee;--b:#ff980066;--c:#ffffff12;--a:#ff9800;--t:#fff3e0}
.dc-hwcard{border-style:dashed}
.dc-img{width:100%;height:auto;border-radius:6px}
.dc-pre{white-space:pre-wrap;overflow-wrap:anywhere}
`;
// src/index.tsx
var AGENT = "dental-analyst";
function Case({ r, onRun }) {
	const name = r.image_path.split("/").pop();
	return /* @__PURE__ */ jsxs("article", {
		className: "dc-card",
		children: [
			/* @__PURE__ */ jsxs("header", {
				className: "dc-row",
				children: [/* @__PURE__ */ jsx("h3", {
					className: "dc-title",
					children: name
				}), /* @__PURE__ */ jsx("span", {
					className: "dc-chip",
					children: r.image_type
				})]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "dc-path",
				children: r.image_path
			}),
			/* @__PURE__ */ jsx("ul", {
				className: "dc-list",
				children: r.findings.map((f, i) => /* @__PURE__ */ jsxs("li", { children: [
					/* @__PURE__ */ jsx("span", {
						className: "dc-tooth",
						children: toothLabel(f)
					}),
					" ",
					/* @__PURE__ */ jsx("span", {
						className: `dc-conf dc-${f.confidence}`,
						children: f.confidence
					}),
					/* @__PURE__ */ jsx("div", { children: f.finding })
				] }, i))
			}),
			r.follow_ups.length > 0 && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("div", {
				className: "dc-label",
				children: "Follow-ups"
			}), /* @__PURE__ */ jsx("ul", {
				className: "dc-plain",
				children: r.follow_ups.map((s, i) => /* @__PURE__ */ jsx("li", { children: s }, i))
			})] }),
			/* @__PURE__ */ jsx("button", {
				className: "dc-btn",
				onClick: () => onRun(r.image_path),
				children: "Run analysis again"
			}),
			/* @__PURE__ */ jsx("p", {
				className: "dc-warn",
				children: DISCLAIMER
			})
		]
	});
}
function Clinical({ onRun }) {
	const [path, setPath] = useState(cases[0]?.image_path ?? "");
	const [q, setQ] = useState("all");
	const shown = cases.filter((c) => q === "all" || c.image_type === q);
	const types = ["all", ...new Set(cases.map((c) => c.image_type))];
	return /* @__PURE__ */ jsxs(Fragment, { children: [
		/* @__PURE__ */ jsxs("p", {
			className: "dc-warn",
			children: [DISCLAIMER, " Findings are for the dentist to check."]
		}),
		/* @__PURE__ */ jsx("p", {
			className: "dc-warn",
			children: "Demo only. Not FDA-cleared. Not for clinical decisions."
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "dc-card",
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "dc-label",
					children: "Run analysis"
				}),
				/* @__PURE__ */ jsx("select", {
					className: "dc-input",
					"aria-label": "Image to analyze",
					value: path,
					onChange: (e) => setPath(e.target.value),
					children: cases.map((c) => /* @__PURE__ */ jsx("option", {
						value: c.image_path,
						children: c.image_path.split("/").pop()
					}, c.image_path))
				}),
				/* @__PURE__ */ jsx("button", {
					className: "dc-btn dc-primary",
					onClick: () => onRun(path),
					children: "Start chat with analyst"
				}),
				/* @__PURE__ */ jsx("div", {
					className: "dc-muted",
					children: "Opens a new chat with a draft message. You press send."
				})
			]
		}),
		/* @__PURE__ */ jsx("div", {
			className: "dc-pills",
			role: "group",
			"aria-label": "Filter by type",
			children: types.map((t) => /* @__PURE__ */ jsx("button", {
				className: `dc-pill${q === t ? " on" : ""}`,
				onClick: () => setQ(t),
				children: t
			}, t))
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "dc-muted",
			children: [shown.length, " case(s)"]
		}),
		shown.map((r) => /* @__PURE__ */ jsx(Case, {
			r,
			onRun
		}, r.image_path))
	] });
}
function Halloween() {
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-hw",
		children: [
			/* @__PURE__ */ jsx("p", {
				className: "dc-muted",
				children: "Just for fun. Not dental advice. Not clinical output."
			}),
			samples.length === 0 && /* @__PURE__ */ jsx("p", { children: "No samples yet." }),
			samples.map((s) => /* @__PURE__ */ jsxs("article", {
				className: "dc-card dc-hwcard",
				children: [
					/* @__PURE__ */ jsx("h3", {
						className: "dc-title",
						children: s.title
					}),
					s.svg && /* @__PURE__ */ jsx("img", {
						className: "dc-img",
						alt: s.title,
						src: `data:image/svg+xml;utf8,${encodeURIComponent(s.svg)}`
					}),
					s.fields.map((f) => /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
						className: "dc-label",
						children: f.label
					}), /* @__PURE__ */ jsx("div", {
						className: "dc-pre",
						children: f.text
					})] }, f.label))
				]
			}, s.id))
		]
	});
}
function DentalPage() {
	const { openChat } = useChatLauncher();
	const [tab, setTab] = useState("clinical");
	const run = (p) => openChat({
		agent: AGENT,
		autoSend: false,
		memoryMode: "incognito",
		message: `Analyze this dental image with the dental-image-analysis skill: ${p}\nReturn the contract JSON and a short summary.`
	});
	return /* @__PURE__ */ jsxs("div", {
		className: `dc-root${tab === "halloween" ? " is-hw" : ""}`,
		children: [
			/* @__PURE__ */ jsx("style", { children: CSS }),
			/* @__PURE__ */ jsx("h2", {
				className: "dc-h",
				children: "Dental Crew"
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-tabs",
				role: "tablist",
				children: [/* @__PURE__ */ jsx("button", {
					role: "tab",
					"aria-selected": tab === "clinical",
					className: tab === "clinical" ? "on" : "",
					onClick: () => setTab("clinical"),
					children: "Cases"
				}), /* @__PURE__ */ jsx("button", {
					role: "tab",
					"aria-selected": tab === "halloween",
					className: tab === "halloween" ? "on" : "",
					onClick: () => setTab("halloween"),
					children: "Halloween corner"
				})]
			}),
			tab === "clinical" ? /* @__PURE__ */ jsx(Clinical, { onRun: run }) : /* @__PURE__ */ jsx(Halloween, {})
		]
	});
}
export { DentalPage as default };
