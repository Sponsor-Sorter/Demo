# Hands-on hub candidate 125

Public 124 stays active until private installed-app and linked-device acceptance.

The room activity buttons reuse the approved illustrated palette, farm and game artwork. Game catalogue preview images are unchanged. The foreground toy train is removed. The existing approved tree-free farmhouse plate replaces the Christmas plate outside December; a seasonal event swaps the plate and station without resetting a farmer's position or held toy.

Session-only activities use ordinary touch/pointer input: bring a ball to the farmer, carry it, drag away to throw with a short wind-up, bounce off room boundaries and catch with another farmer; stack/tumble wooden blocks, wave/pop bubbles, pick/replenish three apples and water growing flowers with a watering can. Existing bells, hens and windmill remain. Activities do not consume tries, award completion progress or write cloud saves.

The existing local WebRTC link carries optional `hub.play` commands and bounded snapshots. One host resolves ownership and continues simulating while a solo-game dialog covers its room. No new signalling, accounts or backend schema is introduced. Old linked clients ignore the optional envelope; their new partner can still use toys locally. Only two updated clients can share these new toys.

Run `scripts/check-littles-hub125.cjs` and `scripts/check-littles-hub125-link.cjs` for physics/input/ownership/transport checks, then the required complete Littles checks. The guarded localhost `/qa/hub125-home` provides visible January/December controls without changing the device clock or production state. It uses the same production art, controllers and combined stylesheets, with mocked account/commerce dependencies and network guards.

Local checks passed 15 model scenarios and the actual two-endpoint controller fixture. The initial browser playtest covered all three carry identities, pointer pickup/throw, a two-block tower, carrying through the farm doorway, all three apples in the basket, bubble creation/pop/expiry, flowers grown to full bloom, and station → Shape Match intro → the same room with the carried item retained. Actual production styles/art were inspected at 844×390, 390×844 and 1024×768. January and December room swaps were both visually checked. These are desktop browser results, not installed-phone acceptance.

Testing found and corrected frame-rate-dependent contact bounces, block depth placement, cancelled rolling-ball velocity, held-object alignment, footer occlusion, fling of non-ball objects and clipped fixture targets. A new fast-placement regression and the final edge-target assertions await the final exact-head CI.

Acceptance still pending: installed Samsung update/play, physical linked-device cooperation and completed game return, complete final CI, hosted-byte read-back, private cohort acceptance and final public cold restart. No new native bundle is required by these web-content-only changes.
