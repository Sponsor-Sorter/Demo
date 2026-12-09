# Meadow Market Littles

Standalone farm game collection for children aged roughly3–6. Updated15 November2026. Original Meadow Markets has its own folder, identity and release.

## Publishing

Private candidate136 keeps highlighted result-button hit areas stationary while preserving glow and celebration artwork. The104-entry full-round, continue/replay and return audit is tracked separately; this source stage does not claim completed native or linked acceptance. Public quality remains135 until that acceptance finishes.

State-machine source audit: `docs/LITTLES_STATE_MACHINES.json` classifies every owned runtime JavaScript and native bridge module, with source hashes, line evidence, domain invariants and the next migration priorities. Regenerate it with `node scripts/inventory-littles-state-machines.cjs --write`; use `--check` to detect drift. The local transport now has a declared transition table and per-attempt cancellation; `node scripts/check-littles-lan-lifecycle.cjs` exercises lifecycle and pairing-screen races without network or new accounts. `meadowTogetherLAN.getStatus()` contains only a bounded copy of transition names/generations, never pairing or account data. This audit is a source candidate, not an activated release. Before shipping these linked-play changes, apply normal cache/release versioning and perform installed-phone plus two-device acceptance.

- Public URL: https://sponsorsorter.com/meadow-market-littles/
- Same GitHub repository and GitHub Pages publication as Meadow Markets.
- Independent folder, `release.json`, service-worker cache, PWA identity and Android package `com.meadowmarket.littles`.
- Prepare an isolated `codex/` branch, update the release/cache and run `node scripts/check-littles.cjs`. Use a pull request, passing game/billing/Android CI and a coordinated shared publishing window. After Pages succeeds, compare public bytes with the exact merge commit and verify the installed phone app.
- Website catalogue reads this game’s own release manifest.
- Web updates prompt between activities. Android wrapper loads this URL; wrapper changes require a newer APK built in `tools/meadow-littles-android/`.
- No changes to original game release number or assets are needed.

## Content

The collection includes farm activities, learning games, word finding, letter/name tracing, balloon letters, animal care, painting, picture puzzles, bee shelters, Harvest Slice, linked play and illustrated farm adventures. Controls stay inside the full-screen farm scene. New instructions use only the approved Jade/Hope, Rhys/Noah and Jay/Mike recordings. Device speech synthesis and unapproved narration are blocked.

The first five classic rebuilds are public at mechanics63: egg catching/carrying/nesting, washing and milking Daisy, bee pollination/bouquets, seed memory/watering/harvesting, and sorting/loading/pushing a market cart. Content65 adds the illustrated trophy matching the approved home controls. Six more farm-friend rebuilds are public at mechanics66 after complete installed-app rounds and the final content68 moving-target fix. Content69 prepares a hands-on Spot the Difference replacement behind the existing private quality gate; activation requires complete installed-app rounds, audio checks and bug fixes. See the acceptance note for the content build.

## Persistence

Separate localStorage `meadow-littles-save-v1`, art IndexedDB `meadow-littles-art-v1`, audio settings and Supabase session. Cloud saves contain progress and completion timestamps, not painting bitmap data. Drawings are saved on this device and can be downloaded. See `MEADOW_LITTLES_BACKEND.md` for isolated tables and ownership policies.

## Plus, ads and rewards

Plus uses the native Google Play product `ml_plus`/`monthly`, reference price A$4.99/month; Google shows the actual price. It removes ads and gives unlimited completed rounds. Free play allows five completed rounds per game per device-local day. Failed or abandoned attempts do not count. Only verified server entitlements grant paid Plus; save-file gems or `adFree` do not establish a purchase. Actual purchase/restore/reconciliation tests are recorded in `LITTLES_NATIVE54.md`; the launcher correction is in `LITTLES_PLAY_LAUNCH56.md`.

The Weekly Farm Fair is public:3/8/15 completed rounds earn bronze/silver/gold trophies and2/3/5 additional completed rounds for every game for that UTC week. Bonuses are used after the normal free allowance; Plus never spends them. Only the first five completions per game per UTC day earn ranking points for everyone. Sharing is off by default, parent-controlled and uses generated farm nicknames.

Production native ads use the configured child-directed G-rated AdMob home banner. Games and dialogs hide the measured banner dock; acceptance builds use Google’s demo unit. Account approval and production integration are complete, but app-store linkage/AdMob review depends on the public Play listing. On the latest authenticated check, corrected Play14/1.0.1 remains in Google review with managed publishing off. These provider statuses must be rechecked before claiming a public store launch or unrestricted ad serving. No store submission or monetisation setting changes are part of the content66 game work.


### Colour fill134 candidate

The original47 outline/preview/thumb files, artwork draft keys and revisions remain unchanged. Separate `art-fill134` geometry follows closed ink contours. Tiny details share a matching-colour parent area to avoid pixel-sized independent targets; the first gallery page contains the20 simpler scenes, with all47 available through More detailed pictures. New masks and lifecycle changes remain behind quality134 until installed-phone and two-device acceptance. Saved PNG pixels are restored under the same keys; display/export covers the old unpainted ink fringe without overwriting stored artwork. Save writes capture immutable snapshots and serialize per run so an older asynchronous save cannot clear a newer edit.

Regeneration: export the existing `meadowArtScenes` catalogue to JSON, then run `python tools/littles-local/build-art-fill134.py --catalogue <catalogue.json> --output <separate-output>` with Pillow/NumPy. Review the47-sheet contact sheet before copying reviewed geometry to `assets/generated/art-fill134`. Run the art-core, all-sheet Chromium and actual art UI tests; source tests do not replace native full rounds and the physical linked-device gate.

The134 geometry metadata and masks are packed into one versioned `art-fill134/bundle.json` critical asset so code/data install atomically within the existing startup request budget. Released geometry bundles are immutable; use a new versioned folder for future geometry changes. The individual47 mask/JSON pairs remain reviewed authoring inputs. A painting captures its quality decision when loading begins so a later quality response cannot mix old/new data during that load.


### Pairing view135 candidate

Installed134 testing found black rendering when reopening the reused pairing dialog after a peer disconnect. Candidate135 retires the closed dialog and builds a new attached container on entry, while retaining a connected transport when leaving a game. Eighteen offline lifecycle cases cover repeated disposal, late completions and connected-device reuse. Native re-pairing/linked drawing and public activation remain pending;134 was never publicly enabled. The immutable art-fill134 bundle, all original artwork and native21 remain unchanged.

