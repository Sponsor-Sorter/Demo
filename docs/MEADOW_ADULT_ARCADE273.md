# Meadow Markets adult farm challenges

Candidate273 adds three main-game-owned games. Littles and its preschool settings remain unchanged.

- **Harvest Rush**: continuous swipe collision, physically separated fruit halves, juice particles and a fading blade trail. Three baskets,30 difficulty levels, combo scoring, limited misses, timed golden harvests and the original sunshine/leaf/basket helpers. Whole fruit and cut pieces use the original atlas proportions and common scale.
- **Garden Guard**:30 faster adult levels, escapes and missed-tap penalties, leaf armour and three boss shields. A generated HD chitin body is rigged to six independently articulated legs and antennae. Acorn clasps, bubble shields and the glowing belly retain their original distinct interactions. Source and rendering avoid per-frame image filters.
- **Meadow Mysteries**: three generated1672×941 HD scenes,20 traced objects per scene, a shuffled target list, two time-penalty hints and incorrect-guess penalties. Drag/pinch/wheel/arrow navigation keeps every image edge reachable. Sixty correctly proportioned target crops are packed into one cached atlas.

All gameplay is fullscreen in both orientations, with safe-area-aware controls inside the artwork. Backgrounds are fullbleed; the main playfield remains the largest region on small phones. Pausing, replay and choosing another game are explicit. Help pauses an active round. Closing releases its controller, observer, frame and DOM references. Previews come from the actual polished game renderer.

## Audio and assets

The three new introductions use the existing **Farmer Jay / Mike – Animation, Explainers & Gaming**, **Farmer Rhys / Noah – YA Audiobooks Narrator**, and **Farmer Jade / Hope – upbeat and clear** voices, Eleven Multilingualv2, the approved.91/.90/.91 speeds, stability.5, similarity.75, style0 and speaker boost. Original exports and hashes are in `assets/audio/arcade273-generation.json`. Six existing matching helper/boss cues retain their approved identities, scripts and hash provenance in `MEADOW_ARCADE273_REUSED_AUDIO.json`. Preschool introductions and “little farmer” endings are not reused.

Short swish, impact and chime layers share the existing effects/mute controls and six-source budget. The approved farming music and MP3 effects remain. Generated artwork prompts/tool mode are recorded in `MEADOW_ARCADE273_ART.json` and `MEADOW_ARCADE273_POLISH_ART.json`. Ant body512×188 retains real alpha; scenes retain their native HD dimensions rather than being enlarged to claim a higher resolution.

## Verified progression and rewards

The private arcade round service issues owner/session-bound seeds and level ceilings. Its shared60Hz rules replay bounded timestamped inputs. Client scores, levels and wins are never accepted as authority. Records, expiry, minimum wall time, idempotency and the same owner wallet lock protect settlement. Pauses count against the online leaderboard time bonus. Canonical farm records include these three games, so closing during settlement does not lose progression.

Each game pays its first three verified daily wins:30 gold,8XP and two apples. Unlimited further play still records verified scores. The existing reward-ticket path can reward an otherwise unpaid winning round once. Paid daily rounds retain the existing `round:` claim contract, preventing a second ticket payout. Global/friend boards and existing weekly awards use the verified play-run table; the weekly award function and its pinned contract are unchanged. No purchase prices, ad configuration, entitlement or real-money flow changes.

## Validation and release gates

-33 deterministic win/loss, rotation, replay and target-geometry cases.
-12 isolated actual-Postgres owner, progression, expiry, idempotency, daily-cap and privilege cases.
-7 isolated edge-origin/session, actor binding, forged/unfinished/reordered input and duplicate cases.
-2 actual farm-engine canonical-record cases, including all eight recognised games and malformed-record rejection.
-15 actual component layouts at320×568,393×852,667×320,844×390 and1024×768, including pause/resume/close.
-Three complete normal-pointer canvas rounds with exact independent replay and result/disposal checks; the fruit/ant rounds also rotate during play. These are isolated component tests with an accelerated clock, not physical-device or production-reward claims.

All changed runtime cache fingerprints are updated while unchanged artwork/audio hashes are reused. Full CI, backend deployment/read-back, public hosting/update acceptance and retained-farm Samsung checks remain explicit release gates. Native Google Play17 continues to load the published web game; no replacement binary is needed for these web assets/rules.
