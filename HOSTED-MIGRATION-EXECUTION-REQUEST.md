# Migration-only execution approval request — November 27, 2026

**Completed November 27 at 11:55 a.m. Eastern under the amended immediate-execution approval.** All 20 migrations committed with the approved hash; post-commit verification passed. See [execution results](HOSTED-MIGRATION-RESULT-20261127.md). The approvals, proposed window and preparation notes below are historical. Do not execute this initial-install package again.

**Window amended by owner November 27, 2026:** “Start the approved migration now, after confirming all pre-migration safety checks pass.” This supersedes the November 28 window below and authorizes execution in the current November 27 session only, with the identical scope, guarded hash, local-backup waiver, preservation requirements and rollback safeguards. No deployment, authentication email, paid service or Netlify publishing-lock change is authorized.

**Approved for the specified future window; not executed.** Approving owner: Kwame. Authorized operator: Codex, with Kwame available for the maintenance window. No deployment, hosted configuration update, account admission, email, paid service or production publishing unlock is included.

**Execution approval received November 27, 2026:** owner stated, “I approve migration-only execution with the scope, hash, and window above.” This authorizes only project `jmsntxwkaneluqgnzzim`, guarded transaction SHA-256 `a0027e77328a31bf0f7abd523f60be1a9613bf4711914dd28fa3d35f391108f5`, during **November 28, 2026, 10:00–10:30 a.m. America/New_York (EST)**, subject to all retained preflight, preservation, freeze and rollback safeguards. Do not execute early or infer permission for a later window. No unattended automation has been created; resume execution in an active session during the approved window. The same scope/hash/window does not require another approval when resumed. Changes to those boundaries require owner approval.

**Owner waiver recorded November 27, 2026:** Kwame explicitly accepts the residual risk of relying on the verified protected local recovery backup and waives the additional encrypted off-machine copy requirement for this migration. This removes only the off-machine custody gate. The local capture and its sealed contents remain intact; no backup/recovery work is repeated. All target, integrity, drift, account-preservation, security, freeze and rollback safeguards remain required. This waiver is not migration execution approval. The sealed backup's historical companion documents remain unchanged; this workspace document records the subsequent owner decision.

## Completed prerequisites

- Refreshed source backup: `capture-2026-11-27T15-24-42-972Z`, in the restricted local recovery vault. A fresh offline restore passed **21 checks across 51 tables**, including both original Auth accounts/identities, whole-row fingerprints, roles, grants, policies, functions and indexes. The additional Storage index is included. No Storage file bytes exist to export.
- All seven settings exports succeeded, including current SMTP and redirects. Relevant Supabase `supautils` permission settings were also read and retained for recovery/rehearsal context.
- All **20 migration sources and 39 original review files** remain unchanged. Original transaction SHA-256: `a165f5b51208d64fc61b761505af2f8b09603fad26aac3ae4f3c539d5a6b4390`.
- Seven new offline cutover checks passed. These tested the new transaction envelope, not another development feature cycle: successful apply as `postgres`, committed ledger, rollback on forced preservation mismatch, original data retained, competing writes blocked, automatic freeze release, and refusal to replay an already-installed package.
- The source was inspected read-only: no `pg_cron` or `pg_net` extension installed, no deployed Edge Functions. Owner confirmed no legacy sign-in/data consumers. Managed platform activity is still possible, so the transaction checks for data drift and aborts rather than ignoring it.
- Approved intended personal-testing URL: **https://familyconnect-test--howareweconnected.netlify.app/phase6.html**. It remains undeployed. Production publishing remains locked according to the owner; no publishing settings were touched.
- Photo uploads may be deferred for personal testing. **Hosted image processing, private upload authorization, quotas, cleanup and end-to-end photo tests must pass before inviting family beta participants.** Personal-testing approval does not authorize family invitations.

## REST-root 401 — explained, no application fix needed

Supabase removed public-key access to the OpenAPI schema at `/rest/v1/`. This is separate from ordinary Data API access. Current checks: anon key at root **401**; the same anon key at a zero-row `families` request **200** and Auth settings **200**; existing server-only service-role key at schema root **200**. The service key was used only in memory for that GET; it was not printed, persisted or added to client code.

FamilyConnect source does not request OpenAPI/Swagger discovery. It uses Supabase Auth and named RPC/table endpoints. This restriction therefore does **not** affect application functionality. Hosted FamilyConnect RPC acceptance still follows migration because those RPCs do not exist yet. Do not rotate keys or weaken grants to make schema discovery public.

Primary source: [Supabase's OpenAPI access change](https://github.com/orgs/supabase/discussions/42949).

## Exact execution artifact

The 20 source SQL files and their original transaction are unchanged. A **new, separately hashed cutover envelope** adds server-side locks, backup-drift checks and pre-commit preservation/security checks around the identical migration statements. This is necessary to close the earlier write-freeze gap; approval of the old transaction alone does not approve this envelope.

Protected file:

`C:\Users\kwame\AppData\Local\FamilyConnect\Recovery\jmsntxwkaneluqgnzzim\capture-2026-11-27T15-24-42-972Z\cutover\guarded-transaction.sql`

**SHA-256: `a0027e77328a31bf0f7abd523f60be1a9613bf4711914dd28fa3d35f391108f5`**

Target: `jmsntxwkaneluqgnzzim`, database `postgres`, existing `postgres` operator through the saved Session-pooler connection with TLS `verify-full`. Keep credentials in the existing protected mechanism; never put passwords in command arguments or chat. Do not use broad `db push/reset`, a development seed, root migration history, or raw source concatenation.

## Server-side write-freeze procedure

1. Owner confirms execution approval, availability and absence of any newly introduced writers. Rely on the verified protected local backup under the explicit off-machine custody waiver above. Keep Netlify production publishing locked, no draft deployment, no Auth emails or login attempts, no other SQL work. Inspect provider health and defer during managed maintenance. Do not change managed roles or grant extra permissions.
2. Operator rechecks project identity, exact 20 hashes, envelope hash, backup seal, current full Auth/legacy fingerprints, schema drift and the observed Supabase runtime permission settings. Stop on unexpected drift. The live `postgres` role has the existing privileges needed for the 36 locks; its existing `supautils.policy_grants` permits Storage policy changes. That platform setting was reproduced only in the offline test, with no hosted role changes.
3. Submit the one guarded transaction with `ON_ERROR_STOP=1`. It acquires **SHARE ROW EXCLUSIVE** locks on **36 existing Auth, legacy application and ordinary Storage tables** in fixed order. This blocks competing inserts/updates/deletes, including Auth session/token/account writes. Normal reads can continue until migration DDL requires stronger locks. Lock acquisition times out after **5 seconds**; the entire transaction has a **120-second** timeout and a **30-second idle** timeout.
4. The freeze deliberately excludes managed migration metadata (`auth.schema_migrations`, `storage.migrations`) and unused vector-storage tables that the operator cannot lock. It is an application/Auth/ordinary-Storage freeze, not a provider-wide infrastructure freeze. No managed grants are changed. Full row counts/fingerprints of **all 51 original tables**, including those excluded from locking, must match the refreshed backup before installation. Unexpected provider or other data activity causes a safe abort where detected.
5. Run the unchanged 20 migrations inside that same transaction. Before committing, compare all original table fingerprints again. The sole expected original-table data addition is the new private `family-private` bucket: the source must have had zero buckets, and the result must have exactly one private WebP bucket with its reviewed size limit. Check exact 20-entry checksum ledger, all family-table RLS, empty admissions/memberships/person mappings, denied legacy API grants, and notifications-only membership in the application Realtime publication.
6. If any check fails, the transaction rolls back, releasing locks. Existing data/accounts remain. No manual grant restoration, account reset, dropped table, or destructive restore is authorized. A disconnected client is not proof of failure: read the ledger first; this initial-install envelope refuses an already-installed schema. Never blindly replay it.
7. On success, commit atomically releases the freeze. Run separate read-only post-commit checks against the same target. Do not deploy or admit anyone. The new beta admission table remains empty. Existing Auth service activity may resume after commit; the freeze is intentionally temporary and leaves no maintenance switch behind.

The exact offline tests used the restored source roles and hosted policy-hook settings, not a superuser workaround. A first local test exposed missing runtime settings in a plain logical restore; no ownership or privilege was changed to hide that failure.

Lock behavior reference: [PostgreSQL 17 explicit locking](https://www.postgresql.org/docs/17/explicit-locking.html). Runtime permission reference: [Supabase supautils policy grants](https://github.com/supabase/supautils#manage-policies).

## Proposed window and rollback decision

**Saturday, November 28, 2026, 10:00–10:30 a.m. America/New_York (EST; 15:00–15:30 UTC).** This is a proposal, not a scheduled or authorized execution. If execution approval or any non-waived safeguard is incomplete, reschedule; do not proceed automatically at that time.

- First 10 minutes: owner confirmation, target/configuration/hash checks and drift comparison.
- Next 5 minutes: one bounded transaction and initial ledger check; actual write freeze is capped at 120 seconds. Stop on lock contention rather than extending the outage or killing other sessions.
- Remaining 15 minutes: independent post-commit account/data/RLS/ledger/bucket checks and owner report.

Before commit, automatic rollback is the recovery mechanism. After a confirmed commit, keep deployment and admission closed if acceptance fails; diagnose and request a reviewed corrective change. A full hosted disaster restore, rollback that discards new data, or reversal to insecure legacy access requires separate approval. Kwame makes that decision; the verified protected local backup supplies recovery custody, not permission to overwrite hosted data.

## Remaining owner step and approval wording

**Off-machine custody is waived for this migration, not completed.** The optional [copy instructions](HOSTED-ENCRYPTED-COPY-INSTRUCTIONS.md) remain available for later. The remaining owner decision is explicit migration-only execution approval; last-minute technical checks still run during the approved window without repeating the completed backup/restore rehearsal.

The final approval request is:

> With my off-machine backup waiver recorded and the verified local backup preserved, I approve Codex to execute the 20 unchanged migrations on Supabase project `jmsntxwkaneluqgnzzim` using guarded transaction SHA-256 `a0027e77328a31bf0f7abd523f60be1a9613bf4711914dd28fa3d35f391108f5`, including its temporary server-side locks and legacy-table API quarantine, during November 28, 2026, 10:00–10:30 a.m. EST. Abort on drift, lock timeout or failed preservation/security checks. Preserve both Auth accounts and all legitimate data. This approval excludes deployment, authentication emails, account admission/founder assignment, paid services and production publishing changes.

If you prefer another window, substitute it explicitly. No migration approval is inferred from preparation approval, alias approval, or completion of the backup.

Evidence: [backup summary](output/hosted-beta/20261127/refreshed-backup.json), [migration integrity](output/hosted-beta/20261127/approval-integrity.json), [cutover package](output/hosted-beta/20261127/cutover-package.json), [cutover test results](output/hosted-beta/20261127/cutover-tests.json), [read-only REST/privilege inspection](output/hosted-beta/20261127/cutover-readiness.json).
