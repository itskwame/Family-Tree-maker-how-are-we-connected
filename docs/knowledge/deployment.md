# Deployment requirements and restrictions

**Historical evidence and approval boundaries, reviewed 2026-11-30.** The 2026-11-30 knowledge-system task authorized no deployment, schema change, production access or real email. Do not execute a linked runner during orientation.

## Latest scoped approval

**Approved, 2026-11-30:** commit/push the reviewed customer-experience changes and deploy them to the existing test draft. Reuse the frozen invitation/upload functions; no migrations, paid services, new features or production unlock. Do not send replacement email until the owner confirms recipient availability. This approval applies only to this release, not future changes.

**Completed:** test-draft presentation deployment and GitHub delivery; production lock retained. [Release report](../../output/customer-experience-release/README.md) records hosted visual checks and the declined post-deployment data/auth comparison. This is not standing authorization to redeploy or send email.

## Artifact and environment boundary

- Default/release builds use [release-config.mjs](../../scripts/release-config.mjs); explicit target and reviewed public configuration are required. No legacy `.env` fallback or service key is allowed in the frontend.
- [netlify.toml](../../netlify.toml) publishes `dist-release`. The release config also permits named, separately reviewed packaging outputs for past updates. This does not authorize publishing those folders.
- Never publish the repository root, `public`, `output`, local fixtures, source archives or demo builds. A successful build is not deployment approval.
- Reviewed test deployment uses scoped invitation/upload functions. Preserve the upload archive and server-only configuration when updating other assets. Scheduled maintenance/digest delivery are not included in the latest recorded invitation package.
- Identify each release by its frozen manifest. The current presentation release is under `output/customer-experience-release`; the prior invitation release is retained for rollback review. Do not rebuild a later HEAD and call it an earlier approved package.

## Required review for a future operational task

Establish current user authorization for the exact action, target, artifact/hash, limits and timing. Prepare relevant tests and a concrete reviewable package. For migrations, confirm a fresh authorized preservation capture, exact transaction/hash/ledger assumptions, drift checks, recovery custody and a tested rollback plan. Historical backup waivers, credentials and completed approvals are not reusable permissions.

After an uncertain execution/send, inspect state under authorization before retrying. Never rerun an initial-install migration or one-shot send blindly. Preserving legitimate data takes precedence over making a rollback look clean.

## Rollback distinctions

- **Before invitation workflow activation:** the exact reviewed rollback was rehearsed against the matching baseline. That fact does not authorize running it now.
- **After real use:** preserve new workflow, account, claim and membership records. Use the reviewed disable/restore approach after current impact assessment; do not delete new data or automatically revoke legitimate access.
- **Website/function rollback:** select a verified previous artifact and compatible backend contract; preserve unrelated functions/configuration. Production publishing remains locked.

Reference artifacts: [latest frozen manifest](../../output/invitation-release/release-manifest.json), [invitation execution](../../output/invitation-release/execution-apply.json), [rehearsal](../../output/invitation-release/fresh-rehearsal.json), [exact rollback SQL](../../output/invitation-policy/local/rollback-reviewed-transaction.sql), [preserving disable SQL](../../output/invitation-policy/local/disable-preserving-data.sql). These are evidence, not runnable instructions.

Older [recovery runbook](../../HOSTED-RECOVERY-RUNBOOK.md) and [rollback plan](../../HOSTED-ROLLBACK-PLAN.md) explain safeguards but contain historical assumptions. Consult [audit](audit.md) before treating their status prose as current. Protected captures and actual configuration are deliberately absent from this knowledge system.
