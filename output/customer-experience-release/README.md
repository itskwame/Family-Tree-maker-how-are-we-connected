# Approved test-draft presentation release

2026-11-30. Owner authorized this reviewed presentation release, its GitHub delivery and test-draft deployment only. Production publishing remains locked. Replacement verification email remains on hold until the owner confirms recipient availability.

## Verified

- [Summary](summary.json), [deployment result](deployment-result.json), [frozen artifact manifest](release-manifest.json).
- Release-only build boundaries passed; no fixtures, private source folders or service credentials in the frontend. Reused the exact frozen invitation and upload archives and streaming metadata. No scheduled functions, migrations or new services.
- [Built-package comparison](gallery-comparison.json) and [hosted comparison](hosted-gallery-comparison.json): six screenshots match the approved gallery pixel-for-pixel (1440 desktop and 390 mobile; landing, empty and active Family Home).
- [Hosted browser checks](hosted-review/validation.json) reused synthetic intercepted responses for signed-in screens. Existing navigation, sign-in gate, guardian self-review restriction and token-free recommendation passed. These are not real-account or real-user journey results.
- The deploy runner verified the same production deploy remained locked after deployment. No database writes or emails were performed.

## Explicit verification limit

The separate read-only post-deployment database/account/auth comparison was declined at the permission prompt and was not run. Preflight checks passed, but this release does not claim an independent after-deployment data-preservation comparison or a complete live backend regression test.

## Invitation and real-user testing

An eligible administrator can open Family Home, expand **Administrator identity reviews** below the family content, verify the existing adult/profile, then choose **I know this adult and verified this profile - approve**. This existing queue performs approval only. Do not use **Approve and send invitation** in the new-request flow, create a duplicate invitation, or send replacement email before availability is confirmed. The invited person still needs verified email and an explicit profile claim.

## Rollback boundary

[Previous test artifact](rollback-target.json) identifies the frozen predecessor and its manifest. If rollback is needed, separately authorize redeployment of those exact prior assets and frozen functions to the same test draft. Do not use production restore/unlock, run SQL rollback, or remove new records. No rollback was executed.
