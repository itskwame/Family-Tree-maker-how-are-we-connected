# Security and privacy requirements

**Approved boundaries and verified implementation pointers, reviewed 2026-11-30.** Current task permissions always control actual access.

- Preserve accounts, identities, relationships, invitations and legitimate records. Email verification, profile claim, membership and founder permission are distinct states; do not infer one from another.
- Require explicit authorized claims. No automatic role escalation or privileged appointment. Ordinary known-adult approval is not permission to bypass protected/disputed/high-risk checks. Read [decisions](decisions.md) and the relevant SQL before changing policy.
- Keep private family data network-scoped; inspect RLS and RPC authorization, not only UI visibility. General recommendations must use a canonical public landing route without family tokens or access grants.
- Keep public signup restricted. Separate family-network creation needs separately authorized founder admission; referring someone does not supply it.
- Never place service credentials in browser configuration, source, screenshots, knowledge, logs, shell arguments or commits. Public-key variable names can be documented; actual values and sensitive endpoints should not be copied here.
- Knowledge must contain no real names/emails, account/person IDs, family relationships, invitation tokens/links, recovery contents, credential paths identifying the hosted project, or raw conversations. Use roles and synthetic examples instead.
- Existing operational reports/scripts can contain personal data and provider identifiers even when tracked. Git tracking is not a safety classification. Read narrowly; do not bulk-index or upload them to an external knowledge service.
- Keep protected recovery material outside the repository and OneDrive. Do not open credential stores, `.env` files or database captures for ordinary orientation. The 2026-11-30 knowledge-system task did not authorize those reads or hosted checks.
- Server media processing must enforce authorization, size/type limits, metadata removal and private exact-path storage. Do not replace it with client-only checks or direct public uploads.
- Measurement is opt-in and minimal. Existing local worksheet distinguishes observed active time from total elapsed time and avoids automatic transmission. No session replay, private-content capture or inferred human-demand claims from automation.
- Dependency security reports are dated observations, not lasting certifications. The October Phase 7 report recorded two moderate legacy router findings; current vulnerability status is unresolved until an authorized current audit.

Sources: [release boundary](../../scripts/release-config.mjs), [invitation broker](../../server/invitation-handler.mjs), [media handler](../../server/media-handler.mjs), [Phase 7 historical audit](../../output/phase7/dependency-audit.json). Do not run these operational paths merely because they are linked.
