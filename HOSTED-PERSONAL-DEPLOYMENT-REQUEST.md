Current result: [draft deployed; email confirmation follow-up pending](HOSTED-PERSONAL-DEPLOYMENT-RESULT.md).

# Personal testing deployment approval — November 27, 2026

Prepared only. No draft deployment, hosted Auth change, founder admission, new Auth account, or real email has been performed during this preparation. Migration and recovery work are complete and were not repeated.

## Verified release and hosting

- Existing Netlify site: `howareweconnected`, ID `b5106d51-ab19-4dca-b090-dbc0c791ef29`, team `itskwame`.
- Production deploy `695bc980d7f29b00080a8b97` is ready and **locked**, verified through Netlify's authenticated API. Keep this deploy and lock unchanged.
- Intended draft URL: **https://familyconnect-test--howareweconnected.netlify.app/phase6.html**. It is not deployed yet. The address is publicly reachable once deployed; privacy comes from database authorization, not secrecy of the URL.
- Netlify `VITE_FC_URL` matches `https://jmsntxwkaneluqgnzzim.supabase.co`; its `VITE_FC_ANON_KEY` is a publishable key accepted by that project's Auth endpoint. Legacy `VITE_SUPABASE_*` values refer to another project. This release does not consume them; do not change the older site's configuration in this operation.
- The reviewed local build uses the same project and a separately verified public anon key from Supabase management. No server credential is bundled. Upload this artifact without rebuilding from Netlify settings. `FAMILYCONNECT_RELEASE_TARGET` is not set on Netlify; the reviewed local build explicitly uses `private-beta`.
- Nine deployment files in `dist-release`; demonstrations and public asset copying disabled, no fixture/development files or known fictional data detected. Uploads and self-service signup disabled. No media/function deployment is included.
- Release manifest SHA256: `77602acf7a74b696ca93e607f67416a08277d6b3c413ab068e7b89f6df8d1831`. Algorithm and individual file hashes: `output/hosted-beta/20261127/personal-deploy-manifest.json`.
- Eight release boundary checks pass. Chrome checks at 1280px and 390px pass without page errors or horizontal overflow. OTP requests were intercepted and verified to contain `create_user:false`; no email was sent. A mocked unapproved authenticated session shows the approval gate and makes no private snapshot or network-creation request.
- Earlier completed hosted verification confirms anonymous private snapshot and legacy access denied, invalid invitation reveals no data, 38 RLS tables and expected service-only grants. This evidence was reused; live authenticated owner testing awaits deployment and email verification.
- Netlify reports `premium:false` / `nf_team_dev`. No paid service, plan change, credit purchase, auto-recharge change, additional project, DNS change, or Git push is authorized. Existing quota exhaustion is a stop condition, not permission to purchase capacity.

## Exact execution scope requested

1. Recheck the artifact hashes, target site, production deploy ID and publishing lock. Deploy the reviewed static `dist-release` directory once as the `familyconnect-test` draft, with no build, functions, source archive or production publish. Prepared CLI command:

   `npm exec --yes --package=netlify-cli -- netlify deploy --site b5106d51-ab19-4dca-b090-dbc0c791ef29 --alias familyconnect-test --dir dist-release --no-build --json`

   Confirm no cached or configured functions/edge functions will be included before running. Verify the returned alias, HTTPS, served asset hashes, headers, anonymous privacy boundaries, and unchanged production deploy/lock. Stop before changing Auth if any check fails.

2. Capture the existing Auth settings privately for rollback, then apply only:

   ```json
   {
     "site_url": "https://familyconnect-test--howareweconnected.netlify.app",
     "uri_allow_list": "https://familyconnect-test--howareweconnected.netlify.app/phase6.html",
     "disable_signup": true
   }
   ```

   The exact callback replaces the older public callback; do not retain localhost or wildcard redirect entries. Preserve SMTP, required email confirmation, email rate limits and all unrelated settings.

3. Create one separate Auth user for **kwameowhite@gmail.com** using the server-side admin create-user operation with `email_confirm:false`, no supplied password, and no invitation email. The owner explicitly selected a separate account after the read-only lookup found zero matches among the two existing users. Recheck exact email uniqueness immediately before creation; if it now exists, stop and inspect rather than duplicating it. Preserve both existing users and identities unchanged.

4. Record the returned UUID privately and admit only that UUID with `fc_beta_authorize(target, true, true, reason)` using a server-only service credential. Reason: owner-approved personal testing and one-use founder admission, November 27, 2026. Do not edit user metadata to grant privileges or manually confirm the email. `beta_active` requires actual email confirmation. The owner will enter their network name/details and explicitly accept administrator responsibility in the application; `fc_beta_start_network` creates that network and consumes founder permission. No other account is admitted or family member invited.

5. Send **one** real passwordless sign-in email through the configured Supabase/Resend SMTP to **kwameowhite@gmail.com**, with `shouldCreateUser:false` and the exact draft callback above. The owner opens the link personally; never record or publish its token. Distinguish provider acceptance from inbox receipt and successful callback. Do not retry a failed/uncertain send automatically. Verify confirmed email, admission, first-administrator flow and desktop/mobile access with the owner after receipt.

6. Keep hosted photo uploads disabled. Completing and validating the authenticated image-processing handler, processing limits and cleanup is mandatory before any family beta invitation. This operation does not deploy that handler.

## Stop and rollback safeguards

If draft verification fails, leave Auth unchanged and stop. If later authentication or authorization checks fail, stop email testing, revoke only the new account's beta admission and withdraw the draft as needed. Restore captured Auth URLs only after assessing their safety; never reopen public signup automatically. Preserve both original accounts, the new account and any legitimate newly created data; no automatic account deletion or database rollback. The protected local recovery backup remains intact. Production publishing stays locked throughout.

## Approval wording

> I approve the reviewed nine-file draft deployment at familyconnect-test--howareweconnected.netlify.app, exact draft-only Auth URLs and disabled public signup, creation of a separate unconfirmed account for kwameowhite@gmail.com while preserving both existing accounts, one-use founder admission for that new account, and one passwordless email test to that address. Keep production publishing locked, photos disabled, and all paid services and family invitations excluded. Stop if the stated verification safeguards fail.

Evidence: `output/hosted-beta/20261127/netlify-personal-preflight.json`, `personal-release-preflight.json`, `personal-release-validation.json`, `personal-deploy-manifest.json`, and the completed `migration-api-verification.json`. Real hosted sign-in and email delivery remain untested until this scope is approved.
