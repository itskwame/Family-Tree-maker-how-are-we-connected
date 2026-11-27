Current personal-testing approval: [reviewed draft, Auth, founder account and email request](HOSTED-PERSONAL-DEPLOYMENT-REQUEST.md). This supersedes older redirect-retention, account-selection and Netlify-access notes below.

# FamilyConnect personal hosted testing — approval review

**Current outcome: backend migration completed and verified November 27, 2026.** See [execution results and remaining personal-test steps](HOSTED-MIGRATION-RESULT-20261127.md). No deployment, authentication email, account admission or Netlify publishing change occurred. Earlier migration gates below are historical; the owner waived off-machine custody and authorized the tested guarded transaction.

Latest continuation: [migration-only execution request](HOSTED-MIGRATION-EXECUTION-REQUEST.md) and [encrypted OneDrive copy instructions](HOSTED-ENCRYPTED-COPY-INSTRUCTIONS.md). The refreshed backup and offline cutover checks now pass; REST-root behavior is explained. The owner approved the proposed testing alias and deferral of photos for personal testing, with hosted photo processing mandatory before family invitations. Older open items below are historical where superseded by that continuation.

Prepared November 27, 2026 (America/New_York). **Review only: no hosted migrations, deployments, configuration changes, account changes or authentication emails were performed.** This update supersedes older readiness notes where they describe SMTP as missing or actual hosted recovery as unproven. The November 17 frozen SQL remains unchanged.

## Recommended first testing URL

**https://familyconnect-test--howareweconnected.netlify.app/phase6.html**

Use the `familyconnect-test` draft-deploy alias on the existing `howareweconnected` Netlify site. This is the proposed address, not a live application: it returned HTTP 404 on November 27. The base Netlify hostname, the custom-domain homepage and the custom-domain `/phase6.html` all currently return the same older website. The production callback is therefore not ready for FamilyConnect authentication.

Netlify supports a stable draft alias without publishing to the production URL. Once deployment is separately approved, verify the authenticated site's ID/domain mapping and its publishing lock, then deploy only the reviewed release artifact to this alias. Do not use `--prod`, unlock publishing, push a release commit that triggers an unintended build, or change DNS. Confirm the exact returned deploy URL before enabling authentication. An alias URL is publicly reachable, not an access-control boundary; the database admission gate must protect family data.

This is the shortest proposed path to personal testing using the existing hosting and Supabase project. No additional domain, Supabase project, paid hosting plan or paid backup service is proposed.

## Current configuration — verified and unverified

| Item | November 27 finding |
| --- | --- |
| Supabase project | `Family Connect`, `jmsntxwkaneluqgnzzim`, `us-east-1`, `ACTIVE_HEALTHY` |
| Browser API URL | `https://jmsntxwkaneluqgnzzim.supabase.co` |
| Browser API credential | Existing public `anon` key retrieved in memory; JWT role/project match. No secret key printed or saved. |
| Connection probes | Auth settings GET: 200. Public REST `families?select=id&limit=0`: 200, no rows requested. REST OpenAPI root: 401 `Invalid API key`, including cache-busting retry. The same key works on actual Auth/table endpoints; root discovery remains an unexplained endpoint-specific discrepancy. Do not rotate keys or weaken grants to address it. New RPC behavior requires checks after approved migration. |
| Exposed API schemas | `public,graphql_public`; search path `public, extensions`. Do not expose `familyconnect` directly. |
| SMTP | `smtp.resend.com`, port `465`, username matches `resend`, saved password field present. Sender `FamilyConnect <noreply@mail.howareweconnected.com>`. |
| Email settings | Confirmation required; 60-second resend minimum; 30 emails/hour. Magic-link and confirmation templates use `ConfirmationURL`. No delivery was tested. |
| Site URL | Still `http://localhost:3000`. |
| Redirect allowlist | Exactly `https://howareweconnected.com/phase6.html`; proposed test callback not yet added. |
| Signups | Enabled; CAPTCHA disabled. Existing beta admission SQL does not prevent bare Auth account creation. |
| Accounts | Two Auth users, two identities, neither email-confirmed. Full Auth/identity row fingerprint matches the verified backup. No recreation, confirmation, password reset or privilege assignment. |
| Database | No `familyconnect` schema or FamilyConnect migration ledger. Three legacy tables empty; zero Storage buckets/objects. |
| Netlify publishing lock | User-confirmed locked; not independently reverified in the dashboard. Both UI tools failed to start and no Netlify connector/CLI credential was available. |
| Resend domain verification | User-confirmed for `mail.howareweconnected.com`; Supabase's saved SMTP configuration independently verified. Provider domain status and billing were not independently read. |
| Legacy consumers | Owner confirmed November 27 that nobody uses the older website to sign in or save family data. |

The legacy `.env` uses `VITE_SUPABASE_URL`. The release build requires **`VITE_FC_URL` and `VITE_FC_ANON_KEY`** explicitly; it does not inherit that old configuration. Keep local development settings separate.

## Concrete configuration changes for later approval

| Setting | Proposed personal-test value |
| --- | --- |
| Supabase Site URL | `https://familyconnect-test--howareweconnected.netlify.app` |
| Additional redirect | Add exact `https://familyconnect-test--howareweconnected.netlify.app/phase6.html`; retain the intended production callback. No wildcard. |
| Public signup | Disable new signups for the initial existing-account-only test. Existing-user login remains the intended route; verify it only after email-test approval. Reopening signup requires a separate decision. |
| Email confirmation, SMTP, resend minimum | Preserve current settings. |
| Release target | `FAMILYCONNECT_RELEASE_TARGET=private-beta` |
| Release API URL | `VITE_FC_URL=https://jmsntxwkaneluqgnzzim.supabase.co` |
| Release key | `VITE_FC_ANON_KEY` set to the verified existing public anon key; never service-role/secret credentials. |
| Build/publish directory | `npm run build:release` / `dist-release` |
| Initial media scope | Propose core graph/onboarding/text testing first; leave `VITE_FC_MEDIA_URL` empty and media/maintenance functions inactive. Photo uploads are not included in this first proposed acceptance scope. Retain all implementation code. |
| First owner | Select the owner's exact existing Auth account through a protected inventory; separately authorize beta admission and one-use founder permission. Do not infer which of the two accounts is the owner. |

The application already requests `location.origin + '/phase6.html'` as its email callback. The proposed exact allowlist entry therefore matches the code. Later, after a separately approved public-site replacement, Site URL can become `https://howareweconnected.com`, retaining the intended production callback.

## Exact migration package for approval

Target: **`jmsntxwkaneluqgnzzim` only**. Candidate: **20 ordered migrations**, unchanged from the successful 12-check rehearsal. All **39 review-manifest files** match; all migration hashes and order match. Regenerating the transaction in memory produces identical bytes.

Execution artifact: [reviewed-transaction.sql](output/hosted-beta/final/reviewed-transaction.sql)

SHA-256: `a165f5b51208d64fc61b761505af2f8b09603fad26aac3ae4f3c539d5a6b4390`

The [current integrity report](output/hosted-beta/20261127/approval-integrity.json) contains all 20 filenames, hashes and order. The [original approval package](HOSTED-MIGRATION-APPROVAL-PACKAGE.md) contains the full execution and rollback review context.

This installs the normalized family graph, relationships, guardians/claims, invitations/builder, profiles/social/messaging, private media policies, notifications, businesses, quotas, messaging revocation and explicit beta admission. It contains no demo imports or automatic account/person/admin assignments. Its first migration revokes anonymous/authenticated API access to the three unused legacy tables while preserving their rows and policies. That access change is part of the approval scope.

The transaction provides an advisory lock, timeouts and a checksum ledger. Matching applied files are skipped; changed checksums fail. Never use broad `supabase db push/reset`, the unrelated root migration chain, or raw SQL concatenation. No migration or function was executed during this review.

## Recovery and remaining execution gates

The protected November 17 capture still has all **16 sealed file hashes intact**, and its successful restore covers **51 tables**. The sealed `recovery-verification.json` contains **21 passing check entries**; earlier prose saying 22 was a counting discrepancy. This review rechecked the saved evidence and hashes, not a new restore.

Both live accounts/identities still match that capture in full-row fingerprint. Schema, table definitions, columns, constraints, triggers, policies, functions, grants, extensions and publication comparisons match across the fields inspected. **One index has appeared since capture:** `storage.idx_multipart_uploads_parts_upload_part` on `(upload_id, part_number)`. Its origin was not independently established. It is outside the candidate's application schema, but it is real backup drift and must not be silently ignored.

Before executing the frozen package:

1. Refresh the protected hosted backup and isolated restore to include the new index and current SMTP/redirect settings. Retain the original verified capture unchanged. This is a separate recovery refresh, not permission to migrate.
2. Copy the newest verified capture and companion scripts to an already-encrypted off-machine destination; verify the copy using `scripts/Verify-FamilyConnectRecoveryCopy.ps1`. Owner confirmed this is **not yet done**. No paid storage purchase is required if an appropriate existing encrypted destination is available.
3. Name the migration/rollback operator and maintenance window. Complete the reviewed server-side write-freeze procedure before cutover. Disabling signup alone does not stop existing Auth updates or other writers, and a Netlify publishing lock does not freeze the database. No improvised managed-role changes are proposed. Any modification to the frozen transaction requires new integrity evidence and rehearsal.
4. Under that controlled window, repeat target, schema/account fingerprints and ledger checks immediately before applying. Verify the same two accounts, identities, credentials and verification state immediately afterward. Compare original-data fingerprints, not just counts.
5. Obtain explicit migration approval for the exact transaction/hash and legacy-access change. Deployment, Auth URL/signup settings, account admission/founder assignment and authentication-email tests are separate approval scopes.

The package is ready for review, **not yet cleared for execution**. The confirmed absence of legacy users resolves the legacy-consumer question, but not recovery custody or the write-freeze gate.

## No additional monthly expense proposal

Reuse the existing Supabase project, Netlify site/draft alias and Resend domain. Keep free tiers, no upgrades/add-ons/auto-recharge, and use a small personal-test audience. Published free-plan allowances checked November 27: Supabase 500 MB database/1 GB Storage; Resend 3,000 emails/month with 100/day; Netlify Free has a hard 300-credit monthly limit. Actual account plans, current usage and billing switches remain to be verified before deployment; this is a zero-additional-subscription proposal, not a guarantee about uninspected billing settings.

Defer photo processing and scheduled cleanup activation until core testing passes; that avoids needing a hosted image worker for the first test. Free-plan limits and pausing can interrupt availability. Do not enable artificial keep-alive traffic, paid backups or another server to avoid those limits.

## Evidence and references

- [Live configuration, API probes, preservation and catalog comparison](output/hosted-beta/20261127/live-preflight.json)
- [Exact migration integrity report](output/hosted-beta/20261127/approval-integrity.json)
- [Current public and proposed testing URLs](output/hosted-beta/20261127/public-hosts.json)
- [Verified backup custody/runbook](HOSTED-MANUAL-BACKUP-STATUS.md)
- [Netlify draft aliases](https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/) and [deploy command](https://cli.netlify.com/commands/deploy/)
- [Supabase redirect configuration](https://supabase.com/docs/guides/auth/redirect-urls)
- Current pricing: [Supabase](https://supabase.com/pricing), [Netlify](https://www.netlify.com/pricing/), [Resend](https://resend.com/pricing)
