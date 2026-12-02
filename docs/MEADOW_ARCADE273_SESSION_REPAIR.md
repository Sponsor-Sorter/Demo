# Arcade273 session repair

The retained Samsung exposed a production integration defect: arcade identity was verified, but the service-role RPC did not carry the authenticated session into the existing three-argument control guard. Start was rejected and the UI safely continued in practice. No online ticket, score or reward was created.

The new RPC wrappers require the verified session UUID, set its transaction-local context, and validate it before start, ticket lookup or finish. Existing private rule, expiry, receipt and reward logic is unchanged. Anonymous/authenticated direct execution remains revoked. The edge supplies the session from its identity check, never request data.

The SQL regression now uses a session-aware three-argument guard and actual public wrappers. Missing/wrong sessions fail; valid sessions retain the existing owner, daily-cap, expiry, progression and idempotency cases. Edge checks assert session propagation for all three RPC calls. Remote CI and a new retained-farm online-start check remain required before accepting the repair. No web asset or native binary changes are needed.
