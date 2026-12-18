package com.meadowmarket.littles;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.util.Base64;

import com.android.installreferrer.api.InstallReferrerClient;
import com.android.installreferrer.api.InstallReferrerStateListener;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.integrity.IntegrityManagerFactory;
import com.google.android.play.core.integrity.IntegrityTokenRequest;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.UUID;

/** One parent-initiated check. Never access referrer text, contacts or platform IDs. */
@CapacitorPlugin(name = "LittlesInvites")
public final class LittlesInvitesPlugin extends LittlesPlayPlugin {
    private static final String STORE = "https://play.google.com/store/apps/details?id=com.meadowmarket.littles";
    private static final String REVIEWS = "https://sponsorsorter.com/game-reviews.html?game=littles";

    // Only the two public destinations are accepted. Never open a caller-supplied URI.
    @PluginMethod public void openReview(PluginCall call) {
        trusted(call, () -> {
            String choice = call.getString("destination", "");
            if (!"website".equals(choice) && !"google_play".equals(choice)) {
                call.reject("Unknown destination.");
                return;
            }
            try {
                String url = "website".equals(choice) ? REVIEWS : STORE;
                getActivity().startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                call.resolve();
            } catch (RuntimeException e) { call.reject("Could not open the review page."); }
        });
    }

    // Show the Android chooser. There is no recipient access or sent/reward callback.
    @PluginMethod public void shareInvitation(PluginCall call) {
        trusted(call, () -> {
            String code = call.getString("code", "");
            if (code == null || !code.matches("LIT-([A-HJ-NP-Z2-9]{4}-){2}[A-HJ-NP-Z2-9]{4}")) {
                call.reject("Invalid invitation.");
                return;
            }
            Intent share = new Intent(Intent.ACTION_SEND).setType("text/plain");
            share.putExtra(Intent.EXTRA_TEXT, "Join me in Meadow Market Littles. In Grown-up settings, open Invite friends and enter " + code + ".\n" + STORE);
            try {
                getActivity().startActivity(Intent.createChooser(share, "Share with a grown-up"));
                call.resolve();
            } catch (RuntimeException e) { call.reject("Could not open sharing."); }
        });
    }

    private PluginCall pending;
    private InstallReferrerClient connection;
    private final android.os.Handler main = new android.os.Handler(android.os.Looper.getMainLooper());
    private final Runnable timeout = this::fail;

    private void disconnect() {
        InstallReferrerClient previous = connection;
        connection = null;
        if (previous != null) {
            try { previous.endConnection(); } catch (RuntimeException ignored) { }
        }
    }
    private void fail() {
        PluginCall previous = pending;
        pending = null;
        main.removeCallbacks(timeout);
        disconnect();
        if (previous != null) previous.reject("First play could not be verified.");
    }
    @Override protected void handleOnDestroy() { fail(); super.handleOnDestroy(); }

    @PluginMethod public void proof(PluginCall call) {
        trusted(call, () -> {
            String challenge = call.getString("challenge", "");
            if (challenge == null || pending != null || BuildConfig.DEBUG || BuildConfig.LITTLES_ADS_DEMO ||
                !challenge.matches("[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}")) {
                call.reject("First play unavailable.");
                return;
            }
            pending = call;
            main.postDelayed(timeout, 20000);
            try {
                InstallReferrerClient client = InstallReferrerClient.newBuilder(getContext()).build();
                connection = client;
                client.startConnection(new InstallReferrerStateListener() {
                    @Override public void onInstallReferrerSetupFinished(int code) {
                        if (connection != client || pending != call) return;
                        if (code != InstallReferrerClient.InstallReferrerResponse.OK) { fail(); return; }
                        try {
                            long ms = Math.multiplyExact(client.getInstallReferrer().getInstallBeginTimestampServerSeconds(), 1000L);
                            disconnect();
                            sign(call, challenge, ms);
                        } catch (Exception e) { fail(); }
                    }
                    @Override public void onInstallReferrerServiceDisconnected() {
                        if (connection == client && pending == call) fail();
                    }
                });
            } catch (RuntimeException e) { fail(); }
        });
    }

    @SuppressWarnings("deprecation")
    private void sign(PluginCall call, String challenge, long installedAt) throws Exception {
        Context context = getContext();
        PackageManager pm = context.getPackageManager();
        String pkg = context.getPackageName();
        PackageInfo info = pm.getPackageInfo(pkg, 0);
        if (!"com.android.vending".equals(pm.getInstallerPackageName(pkg)) ||
            installedAt <= 0 || installedAt > info.firstInstallTime + 60000L ||
            info.firstInstallTime - installedAt > 86400000L) { fail(); return; }
        // This random value is scoped to the app, distinct from all ad and billing state.
        SharedPreferences prefs = context.getSharedPreferences("littles-first-play",Context.MODE_PRIVATE);
        String random = prefs.getString("installation",null);
        if (random == null) {
            random = UUID.randomUUID().toString();
            if (!prefs.edit().putString("installation",random).commit()) { fail(); return; }
        }
        MessageDigest sha = MessageDigest.getInstance("SHA-256");
        StringBuilder hash = new StringBuilder();
        for (byte b : sha.digest(random.getBytes(StandardCharsets.UTF_8))) {
            hash.append(Character.forDigit((b >> 4) & 15, 16)).append(Character.forDigit(b & 15, 16));
        }
        int version = BuildConfig.VERSION_CODE;
        String binding = "littles-first-play-v1|" + challenge + "|" + installedAt + "|" + hash + "|" + version;
        String nonce = Base64.encodeToString(sha.digest(binding.getBytes(StandardCharsets.UTF_8)),
            Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING);
        IntegrityManagerFactory.create(context).requestIntegrityToken(
            IntegrityTokenRequest.builder().setNonce(nonce).build()
        ).addOnFailureListener(error -> { if (pending == call) fail(); })
         .addOnSuccessListener(token -> {
            if (pending != call) return;
            main.removeCallbacks(timeout);
            pending = null;
            trusted(call, () -> {
                JSObject output = new JSObject();
                output.put("integrityToken",token.token());
                output.put("installHash",hash.toString());
                output.put("installedAt",installedAt);
                output.put("version",version);
                call.resolve(output);
            });
        });
    }
}
