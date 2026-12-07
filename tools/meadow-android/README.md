# Meadow Markets Android test app

The Android wrapper opens the current game at https://sponsorsorter.com/meadow-and-market/. Farm content updates prompt inside the game. The Play flavor checks Google Play for Android app updates; the direct-APK flavor checks native-release.json separately.

## Flexible Google Play updates

The18/1.7.8 internal bootstrap introduces background app downloads. Candidate19/1.7.9 is the higher-version acceptance target with the same native update implementation. A real Play18→19 download, continued play, Later, explicit restart and retained farm must pass before production promotion. Source version numbers and controlled callback tests alone are not delivery evidence.

Google Play displays consent, then downloads using FLEXIBLE while the player keeps playing. Settings shows byte progress. When ready, the game waits for an idle break and offers Restart & update or Later. Completion is never automatic: the player must choose restart, pending farm actions must finish saving, and account/conflict guards must pass. Downloaded state is recovered after normal resume. Store navigation remains an explicit fallback if flexible updates are unavailable. Existing17 players need an ordinary Play update once to obtain the new native bridge.

Run `node scripts/check-meadow-native-updates279.cjs` from the repository root for shipping-Java controlled callback contracts, and `node --test scripts/check-meadow-flexible279.cjs` for the actual UI-module/save guards. Both are distinct from real-device Play acceptance. Keep the existing upload signing identity and preserve the installed Play app; do not uninstall or clear player data for update testing.

## Build

Requires Node 22, JDK 21 and an Android SDK matching android/variables.gradle. Set ANDROID_HOME or ANDROID_SDK_ROOT; Windows also detects the standard Android Studio SDK and JDK.

Run npm ci, then npm run android:debug in this folder. The APK is android/app/build/outputs/apk/debug/app-debug.apk.

The APK contains a small reconnect page and app icon. The live game downloads the same full-resolution artwork/audio as the browser and reuses its verified service-worker cache. The former duplicated media bundle is removed; this reduces the test APK from93MB to about4.8MB. First launch needs internet. Existing cached content can still load through the game service worker; this is not a new guarantee of fully offline accounts or multiplayer.

Debug signing uses the local Android debug keystore. Keep the same signing key to update an existing installation. Keystores and machine-specific SDK paths are not stored here.

Online saves and accepted-friend visits use the game's existing Supabase integration and ownership policies. No service keys belong in this project.

## Native updates and account storage

The direct-APK MeadowUpdates accepts only the fixed HTTPS Meadow manifest and APK paths, rejects redirects, bounds manifest/download sizes, verifies exact SHA256/byte count, checks package ID and a strictly newer versionCode, and compares the APK signer to the installed app. Android's installer performs its own package verification and asks the owner to install. Unknown-app installation permission is owner-controlled; the app cannot silently grant it. This permission/flow is only for the direct sideload distribution. The Play flavor uses Google's app-update API and has no APK installer or unknown-source permission.

MeadowVault uses Android Keystore AES-GCM for game/guest tokens. Legacy WebView copies migrate only after a verified write; unreadable/locked vaults fail closed. Ciphertext is excluded from backup/device transfer because its key is bound to the device. This does not protect against JavaScript compromised inside the trusted game origin. Browser and old1.5.1 APK storage stay browser-compatible until that native APK is updated.

Local verification: run `android/gradlew.bat -p android testDebugUnitTest assembleDebug` with JDK21. MeadowUpdateRulesTest covers URL tricks, malformed manifests, truncation/hash mismatch, wrong package, old/wrong version and signer mismatch. Native installer/rotation/token-migration acceptance still requires the test phone.
