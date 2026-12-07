package com.meadowandmarket.game;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.appupdate.*;
import com.google.android.play.core.install.InstallStateUpdatedListener;
import com.google.android.play.core.install.model.*;

/** Google Play owns download, signature verification and installation. */
@CapacitorPlugin(name="MeadowUpdates")
public class MeadowUpdatesPlugin extends MeadowPlayPlugin {
    private AppUpdateManager manager;
    private JSObject lastState;
    private boolean requesting;
    private final InstallStateUpdatedListener listener = state -> {
        JSObject result = base();
        result.put("updateState", stateName(state.installStatus()));
        result.put("available", state.installStatus() != InstallStatus.INSTALLED);
        result.put("bytesDownloaded", state.bytesDownloaded());
        result.put("bytes", state.totalBytesToDownload());
        publish(result);
    };

    @Override public void load() {
        manager = AppUpdateManagerFactory.create(getContext());
        manager.registerListener(listener);
    }

    private JSObject base() {
        JSObject result = new JSObject();
        result.put("store", true);
        result.put("flexible", true);
        result.put("canInstall", true);
        result.put("installedVersion", BuildConfig.VERSION_NAME);
        if (lastState != null) result.put("availableVersion", lastState.optString("availableVersion"));
        return result;
    }

    static String stateName(int state) {
        switch (state) {
            case InstallStatus.PENDING: return "pending";
            case InstallStatus.DOWNLOADING: return "downloading";
            case InstallStatus.DOWNLOADED: return "downloaded";
            case InstallStatus.INSTALLING: return "installing";
            case InstallStatus.INSTALLED: return "installed";
            case InstallStatus.FAILED: return "failed";
            case InstallStatus.CANCELED: return "canceled";
            default: return "idle";
        }
    }

    private JSObject snapshot(AppUpdateInfo info) {
        JSObject result = base();
        String state = stateName(info.installStatus());
        boolean available = info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE;
        if (state.equals("idle") && available) state = "available";
        result.put("availableVersion", String.valueOf(info.availableVersionCode()));
        result.put("available", available || info.installStatus() == InstallStatus.DOWNLOADED
                || info.installStatus() == InstallStatus.DOWNLOADING || info.installStatus() == InstallStatus.PENDING);
        result.put("flexibleAllowed", info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE));
        result.put("updateState", state);
        result.put("bytesDownloaded", info.bytesDownloaded());
        result.put("bytes", info.totalBytesToDownload());
        return result;
    }

    private void publish(JSObject state) {
        lastState = state;
        notifyListeners("updateState", state);
    }

    @PluginMethod public void check(PluginCall call) {
        trustedPage(call, () -> manager.getAppUpdateInfo()
            .addOnSuccessListener(info -> { JSObject state = snapshot(info); publish(state); call.resolve(state); })
            .addOnFailureListener(e -> call.reject("Could not check Google Play. Keep playing and try again later.")));
    }

    @PluginMethod public void install(PluginCall call) {
        trustedPage(call, () -> {
            if (requesting) { call.reject("An update request is already open."); return; }
            requesting = true;
            // AppUpdateInfo is single-use: fetch a fresh instance on every retry.
            manager.getAppUpdateInfo().addOnSuccessListener(info -> {
                JSObject state = snapshot(info);
                if (info.installStatus() == InstallStatus.DOWNLOADED
                        || info.installStatus() == InstallStatus.DOWNLOADING || info.installStatus() == InstallStatus.PENDING) {
                    requesting = false; publish(state); call.resolve(state); return;
                }
                if (info.updateAvailability() != UpdateAvailability.UPDATE_AVAILABLE
                        || !info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE)) {
                    requesting = false; publish(state); call.resolve(state); return;
                }
                manager.startUpdateFlow(info, getActivity(), AppUpdateOptions.newBuilder(AppUpdateType.FLEXIBLE).build())
                    .addOnSuccessListener(result -> {
                        requesting = false;
                        JSObject response = base();
                        response.put("available", true);
                        response.put("updateState", result == Activity.RESULT_OK ? "pending" : "canceled");
                        // A quick download can finish before the consent task callback.
                        if (lastState != null && result == Activity.RESULT_OK
                                && ("downloaded".equals(lastState.optString("updateState"))
                                    || "downloading".equals(lastState.optString("updateState")))) response = lastState;
                        publish(response); call.resolve(response);
                    }).addOnFailureListener(e -> { requesting = false; call.reject("The update could not start. Your current game is unchanged."); });
            }).addOnFailureListener(e -> { requesting = false; call.reject("Connect to Google Play and try the update again."); });
        });
    }

    @PluginMethod public void complete(PluginCall call) {
        trustedPage(call, () -> manager.getAppUpdateInfo().addOnSuccessListener(info -> {
            if (info.installStatus() != InstallStatus.DOWNLOADED) { call.reject("The update is not ready yet."); return; }
            // Only the player's explicit Restart & update action enters here.
            manager.completeUpdate().addOnSuccessListener(unused -> call.resolve())
                .addOnFailureListener(e -> call.reject("Could not install the update. Keep playing and try again later."));
        }).addOnFailureListener(e -> call.reject("Could not confirm the downloaded update.")));
    }

    @PluginMethod public void openStore(PluginCall call) {
        trustedPage(call, () -> {
            try { getActivity().startActivity(new Intent(Intent.ACTION_VIEW,
                Uri.parse("market://details?id=" + getContext().getPackageName())).setPackage("com.android.vending")); call.resolve(); }
            catch (Exception e) { call.reject("Google Play is unavailable on this device."); }
        });
    }

    @Override protected void handleOnResume() {
        if (manager != null) manager.getAppUpdateInfo().addOnSuccessListener(info -> publish(snapshot(info)));
    }

    @Override protected void handleOnDestroy() {
        if (manager != null) manager.unregisterListener(listener);
    }

    @PluginMethod public void allowInstalls(PluginCall call) { call.reject("Google Play handles app updates."); }
}
