# Linked friend visibility

A received presence packet is stamped with `performance.now()`. A requestAnimationFrame callback can carry an earlier timestamp even though it is being drawn after the packet arrived. Passing that earlier frame timestamp to the presence freshness check briefly rejected a valid friend on each affected frame.

The renderer now checks freshness using the same current monotonic clock as receipt. Animation still uses the frame timestamp. Network packets, smoothing, stale-peer expiry, avatars, approved voices, toys, saves and native binaries are unchanged.

The actual shipping draw function is exercised with 120 receive/frame interleavings, stale/disconnected/other-room boundaries and stale movement. Public activation requires the installed app and real linked-device check of this correction.
