# Littles 118 — welcome VIP stickers

Two illustrated farm stickers flank the existing three farmers and “A little adventure awaits” welcome area on wider screens. Compact phones place the pair directly beneath that welcome, keeping the farmers, copy and large touch targets readable.

The gold crown sticker describes VIP / the existing Littles Plus monthly subscription. The green barn sticker explains its existing unlimited completed rounds and no-ad benefits. Both open the existing grown-up arithmetic gate and settings; neither starts checkout. Active verified Plus, including complimentary Plus, hides the offers. There are no purchase prompts during games, new voice clips, account/save fields, provider changes or entitlement changes.

`commerce.getOffer()` reads and validates the existing native `LittlesStore.products()` result for `ml_plus` / `monthly` / `P1M`. Native errors or mismatched products show an unspecified monthly plan rather than a fallback purchase price. Browser-only display uses the configured AUD4.99 reference price and labels it as a reference. The existing parent subscription section retains the renewal, actual checkout price and cancellation disclosures. Prices are inserted with `textContent`.

The feature is held behind existing quality build 118. Code, stylesheet and both alpha PNGs belong to the strict 118 cache manifest. The two 256px icons total about 203KB; their generated originals are retained outside deployment at `C:/Users/jrbwi/.codex/generated_images/01a15c4c-ab18-7e71-b610-3ae086f39918/exec-257fab23-3331-478a-8138-2b17a39d6151.png` and `exec-6039ff90-cd29-484d-aa46-a067d41be513.png`.

Validation uses source pricing/account-context regressions and the guarded localhost full-app fixture `/qa/vip118-home`. It mocks native product responses and the existing QA identity; it cannot create production Auth users or start purchases. Physical installed-app acceptance and public activation must be recorded separately before claiming delivery. Evidence is retained in `D:/Chat Gpt/workspaces/littles-reviews117-qa`.
