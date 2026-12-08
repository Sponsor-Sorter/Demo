# More hands-on cooking at the kitchen counter

Candidate131 adds three games to the existing grouped cooking counter. Public130 remains the accepted release until source checks, six installed-app rounds and physical linked-device acceptance pass.

- **Fluffy Farm Pancakes / Jade–Hope:** picture ingredients, submerged spoon mixing, controlled batter pouring, both cooking sides, an upward spatula flip, a three/four-pancake stack, matching fruit and a persistent honey drizzle. Two easy orders or three harder orders.
- **Garden Pizza Bakers / Rhys–Noah:** roll dough through real finger coverage, reveal textured tomato sauce inside the crust, follow a four/six-topping order, physically open/load/close/bake/open/remove the pizza board, follow two/four cutting guides and serve visibly separated slices. Two/three orders.
- **Picnic Sandwich Shop / Jay–Mike:** wash produce, follow three/four slicing guides, choose and spread the recipe spread, stack four/six layers, press the top bread, fold both parchment sides and drag the parcel into the basket. Two/three orders.

The controls reuse the approved full-screen farmhouse scene, clear intro lettering, large targets, original character art and existing kitchen menu. Pause/background changes stop cooking and motion time. Painting is rebuilt from persistent normalized strokes and cached between changes. Two genuine wrong matching choices reveal a glowing optional hint; it highlights the expected picture without completing it. A cancelled gesture is free. Motion and completion are guarded against duplicate inputs, stale asynchronous preparation and repeated awards.

New IDs are `kitchen_pancakes`, `kitchen_pizza`, `kitchen_sandwiches`. They use the existing access/begin and shared `christmasOptions.completed` path, with existing daily limits, stars, records and saves. The prepared server registration changes only those three allowlist IDs, pins the accepted function SHA and preserves all auth, commerce, grants and scoring logic.

Narration uses the approved original Hope, Noah and Mike voices and existing approved natural settings. New scripts are tracked in the QA handoff; generic existing gather/mix/praise recordings are reused only when the words and farmer fit. No speech synthesis or voice processing is introduced.

Artwork: original built-in image generation, `assets/generated/kitchen131/generation.json`; the transparent4×4 utensil/food atlas and three illustrated activity previews are copied unchanged into the project. Existing room/oven/character images remain.

Release gates: model action-order and invalid-input checks; six full pointer/browser rounds including compact phone/tablet, hints, painting and pause/resize retention; original130 kitchen regression; exact original voice hashes; all required branch/Main CI; guarded private delivery to the existing Samsung; six full easy/harder installed-app rounds; real Samsung↔physical computer LAN pairing, all three farmer choices and full new-game kitchen returns; public CAS clearing the cohort; ordinary public cold/save acceptance. No new production test accounts, save injection, purchases, OS changes or native reinstall is needed.
