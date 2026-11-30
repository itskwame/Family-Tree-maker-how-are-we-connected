> Historical record: retained as evidence of its dated scope. Some status and next-step statements below are superseded. Read the [current knowledge summary](docs/knowledge/status.md) before acting. This file grants no new authorization.

# Hosted migration completed — November 27, 2026

**The approved 20-migration transaction completed successfully on Supabase project `jmsntxwkaneluqgnzzim` at 11:55 a.m. Eastern (16:55 UTC). Post-commit database, configuration and anonymous API checks passed, finishing at approximately noon Eastern.**

Owner authorization changed the window to immediate execution on November 27 while retaining the approved scope and hash. The explicit off-machine backup waiver remained in effect. The protected local recovery capture was preserved unchanged.

Executed guarded transaction SHA-256:

`a0027e77328a31bf0f7abd523f60be1a9613bf4711914dd28fa3d35f391108f5`

## Before execution

Read-only checks confirmed the fixed project identity, healthy service/provider status, verified TLS, unchanged Auth/API/SMTP/runtime configuration, all 20 migration source hashes, all 39 reviewed artifact hashes, and all 91 sealed recovery-file hashes. All 51 original table fingerprints and all inspected schema/catalog categories matched the refreshed backup. Neither FamilyConnect schema nor migration ledger existed before execution.

Only the approved SQL file was submitted, through the existing protected credential mechanism. No SQL regeneration, migration-source edit, role escalation, account reset or permission workaround was used. Passwords were passed through process input, not command arguments or repository files. Private diagnostics and before/after inventories remain in a separate restricted migration audit folder beside the recovery captures; the sealed backup was mounted read-only.

## Hosted database results

- All **20 ledger entries and hashes** match the approved order/package. The client completed with exit code zero; no SQL failure or rollback was required.
- Both existing Auth users and both identities match the pre-migration full-row fingerprint, including credentials, verification state and metadata. Neither account was recreated, confirmed, promoted or admitted.
- Original data across **51 tables** was checked. The only expected data addition to a pre-existing table was the single new private Storage bucket; that table was empty beforehand. All other original table row fingerprints match exactly.
- Existing table ownership/RLS/grants remain unchanged except the explicitly approved legacy API quarantine. Existing roles, role memberships, default grants, extensions and pre-existing functions match their prior state.
- All **38 FamilyConnect tables** have row-level security. No beta admissions, family memberships or person-account assignments were created.
- The hosted catalog matches the successful rehearsal for **38 table definitions/grants, 46 function permission/configuration entries and two Storage policies**.
- `family-private` is private, accepts only `image/webp`, and has a 1,500,000-byte object limit. Browser direct-write policies are absent. This creates the storage security configuration; hosted photo processing is not yet deployed or enabled.
- Only `familyconnect.notifications` is in the application `supabase_realtime` publication. Unrelated managed publications were preserved.
- Privileged media, maintenance and account-administration RPCs are inaccessible to anonymous/authenticated clients. Security-definer search paths are pinned. Anonymous execution is restricted to invitation preview.
- The three legacy tables deny the removed anonymous/authenticated API access, as approved.

All **22 post-commit database/security checks** passed. The temporary write-freeze locks ended with transaction commit; no persistent maintenance switch or managed-role change was left behind.

## Read-only API and service results

- Anonymous legacy-table request: HTTP 401 with PostgreSQL `42501` permission denial — expected after quarantine.
- Anonymous `fc_snapshot` request: HTTP 401 with `42501` — expected authentication boundary.
- Invalid-token invitation preview: HTTP 200 with `{}` — the exact reviewed safe response; no invitation or personal data returned.
- Auth/SMTP/API/runtime settings remain unchanged. Email confirmation remains required. Site URL is still `http://localhost:3000`; the existing production callback remains allowlisted. `familyconnect` is not exposed as a direct Data API schema.
- The project remains healthy and no Edge Function deployment occurred.

The initial API verification assertion expected a null invalid-invitation result; inspection confirmed the approved SQL explicitly returns `{}`. Only the verification assertion was corrected. No hosted function or application implementation was changed.

## Scope preserved and next step

No website deployment, authentication email, account admission/founder assignment, paid service activation, or Netlify publishing-lock change occurred. No production website replacement occurred. The lock's dashboard state was not re-inspected; no Netlify operation was issued. The approved draft alias remains the intended future personal-testing URL:

**https://familyconnect-test--howareweconnected.netlify.app/phase6.html**

The backend migration is complete, but the personal-testing website is not deployed. Next work requires separate approval for the concrete draft deployment and Auth URL/signup configuration; authentication delivery tests and exact owner admission/founder assignment also remain separately controlled. No authenticated user session or end-to-end hosted application flow was exercised in this migration-only task.

Photo uploads may remain deferred for initial personal testing. **Hosted photo processing, authorized private uploads, quotas, cleanup and end-to-end photo verification must be completed before inviting family beta participants.**

## Evidence

- [Final preflight](output/hosted-beta/20261127/migration-preflight-result.json)
- [Exact transaction execution result](output/hosted-beta/20261127/migration-apply-result.json)
- [Post-commit preservation/security result](output/hosted-beta/20261127/migration-post-result.json)
- [Hosted catalog and API verification](output/hosted-beta/20261127/migration-api-verification.json)
- [Unchanged service configuration](output/hosted-beta/20261127/migration-services-post.json)
- [Owner approval and safeguards](HOSTED-MIGRATION-EXECUTION-REQUEST.md)

Do not rerun the initial-install transaction. Any future database change requires its own reviewed scope; the successful commit is recorded in the hosted checksum ledger.
