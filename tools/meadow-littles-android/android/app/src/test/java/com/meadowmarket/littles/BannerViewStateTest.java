package com.meadowmarket.littles;

import static org.junit.Assert.*;
import org.junit.Test;

public class BannerViewStateTest {
    @Test public void aLoadingBannerCannotBecomeVisibleEarly() {
        BannerViewState state = new BannerViewState(4);
        assertFalse(state.show(4));
        assertFalse(state.loaded());
        assertFalse(state.hide());
        assertEquals(BannerViewState.Phase.LOADING, state.phase());
    }
    @Test public void loadedHiddenBannerCanResumeAcrossManyRoundsWithoutRetirement() {
        BannerViewState state = new BannerViewState(4);
        assertTrue(state.onLoaded(4));
        for (int round = 0; round < 200; round++) {
            assertTrue(state.requestShow(4));
            assertTrue(state.show(4));
            assertTrue(state.hide());
            assertTrue(state.loaded());
            assertFalse(state.hide());
        }
        assertEquals(BannerViewState.Phase.HIDDEN, state.phase());
    }
    @Test public void hiddenLoadCompletionDoesNotResurrectAVisibleAd() {
        BannerViewState state = new BannerViewState(4);
        assertTrue(state.requestShow(4));
        state.hide();
        assertTrue(state.onLoaded(4));
        assertEquals(BannerViewState.Phase.HIDDEN, state.phase());
        assertFalse(state.canShow(4));
        assertFalse(state.show(4));
        assertTrue(state.requestShow(4));
        assertTrue(state.show(4));
    }
    @Test public void oldOwnerCallbacksCannotLoadOrShow() {
        BannerViewState state = new BannerViewState(4);
        assertFalse(state.onLoaded(5));
        assertFalse(state.show(5));
        assertFalse(state.requestShow(5));
        assertTrue(state.onLoaded(4));
        assertFalse(state.show(5));
    }
    @Test public void retirementIsTerminalAndExactlyOnce() {
        BannerViewState state = new BannerViewState(4);
        state.onLoaded(4);
        state.requestShow(4);
        state.show(4);
        assertTrue(state.retire());
        assertFalse(state.retire());
        assertFalse(state.onLoaded(4));
        assertFalse(state.show(4));
        assertFalse(state.requestShow(4));
        assertFalse(state.hide());
        assertFalse(state.loaded());
        assertFalse(state.ownedBy(4));
    }
    @Test public void automaticRefreshKeepsTheExistingVisibilityDecision() {
        BannerViewState state = new BannerViewState(4);
        state.onLoaded(4);
        state.requestShow(4);
        state.show(4);
        state.onLoaded(4);
        assertEquals(BannerViewState.Phase.VISIBLE, state.phase());
        state.hide();
        state.onLoaded(4);
        assertEquals(BannerViewState.Phase.HIDDEN, state.phase());
        assertFalse(state.show(4));
    }
}
