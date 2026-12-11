package com.meadowmarket.littles;

/** Owner-bound banner lifetime. Hiding a round is not final disposal. */
final class BannerViewState {
    enum Phase { LOADING, HIDDEN, VISIBLE, RETIRED }
    private final int ownerEpoch;
    private Phase phase = Phase.LOADING;
    private boolean requested;

    BannerViewState(int ownerEpoch) { this.ownerEpoch = ownerEpoch; }
    Phase phase() { return phase; }
    boolean ownedBy(int currentEpoch) {
        return ownerEpoch == currentEpoch && phase != Phase.RETIRED;
    }
    boolean loaded() { return phase == Phase.HIDDEN || phase == Phase.VISIBLE; }
    boolean requestShow(int currentEpoch) {
        if (!ownedBy(currentEpoch)) return false;
        requested = true;
        return true;
    }
    boolean onLoaded(int currentEpoch) {
        if (!ownedBy(currentEpoch)) return false;
        if (phase == Phase.LOADING) phase = Phase.HIDDEN;
        return true;
    }
    boolean canShow(int currentEpoch) {
        return ownedBy(currentEpoch) && requested && loaded();
    }
    boolean show(int currentEpoch) {
        if (!canShow(currentEpoch)) return false;
        phase = Phase.VISIBLE;
        return true;
    }
    boolean hide() {
        requested = false;
        if (phase != Phase.VISIBLE) return false;
        phase = Phase.HIDDEN;
        return true;
    }
    boolean retire() {
        if (phase == Phase.RETIRED) return false;
        requested = false;
        phase = Phase.RETIRED;
        return true;
    }
}
