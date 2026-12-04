# Hands-on hub candidate 125

Public 124 stays active until private installed-app and linked-device acceptance.

The room activity buttons reuse the approved illustrated palette, farm and game artwork. Game catalogue preview images are unchanged. The foreground toy train is removed. The existing approved tree-free farmhouse plate replaces the Christmas plate outside December; a seasonal event swaps the plate and station without resetting a farmer's position or held toy.

Session-only activities use ordinary touch/pointer input: bring a ball to the farmer, carry it, drag away to throw with a short wind-up, bounce off room boundaries and catch with another farmer; stack/tumble wooden blocks, wave/pop bubbles, pick/replenish three apples and water growing flowers with a watering can. Existing bells, hens and windmill remain. Activities do not consume tries, award completion progress or write cloud saves.

The existing local WebRTC link carries optional `hub.play` commands and bounded snapshots. One host resolves ownership and continues simulating while a solo-game dialog covers its room. No new signalling, accounts or backend schema is introduced. Old linked clients ignore the optional envelope; their new partner can still use toys locally. Only two updated clients can share these new toys.

Run `scripts/check-littles-hub125.cjs` and `scripts/check-littles-hub125-link.cjs` for physics/input/ownership/transport checks, then the required complete Littles checks. The guarded localhost `/qa/hub125-home` provides visible January/December controls without changing the device clock or production state. It uses the same production art, controllers and combined stylesheets, with mocked account/commerce dependencies and network guards.

Acceptance is pending: actual compact phone/tablet layout and pointer checks, all three farmer poses, installed Samsung app update/play, physical linked-device cooperation and game return, hosted-byte read-back, private cohort acceptance and final public cold restart. No new native bundle is required by these web-content-only changes.
