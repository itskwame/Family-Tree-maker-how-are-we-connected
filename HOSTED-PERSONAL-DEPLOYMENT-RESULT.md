> Historical record: retained as evidence of its dated scope. Some status and next-step statements below are superseded. Read the [current knowledge summary](docs/knowledge/status.md) before acting. This file grants no new authorization.

Current update ? November 27, 2026: Supabase confirmed kwameowhite@gmail.com is email-verified. The approved one-use founder admission has now been activated. Click ?Check approval again? in the signed-in application to begin network creation. Earlier paused-admission notes below describe the prior state.

# Controlled personal-testing deployment — November 27, 2026

Draft deployed successfully. The initial OTP request was rejected before sending. The owner then separately approved one existing-account confirmation email; Supabase accepted that request with HTTP 200. Inbox receipt and successful verification are still pending. Founder admission remains paused until verification. No automatic retry was made.

## Live address and release

https://familyconnect-test--howareweconnected.netlify.app/phase6.html

Netlify deploy ID: `6b09bd8c0b6745f366637421`. All eight served release files match the approved nine-file manifest (the ninth file, `_headers`, is Netlify configuration). HTTPS and security headers verified. Desktop 1280px and mobile 390px browser checks pass without page errors or horizontal overflow. No demo assets, media handler, server functions or source archives were deployed.

The older production deploy remains `695bc980d7f29b00080a8b97`, unchanged and locked. No paid services, plan changes, family invitations or production publication occurred.

## Auth and account preservation

- Site URL: `https://familyconnect-test--howareweconnected.netlify.app`
- Sole allowed callback: `https://familyconnect-test--howareweconnected.netlify.app/phase6.html`
- Public signup disabled; email confirmation required. Existing SMTP and rate limits preserved.
- Separate account created for `kwameowhite@gmail.com`; three total Auth accounts now exist. Both original user and identity row fingerprints remain unchanged.
- At the latest check, owner email remains unconfirmed. Founder admission was paused after the rejected email, following the approved failure safeguard. No effective founder access, network or administrator membership has been created.
- Anonymous private snapshot, self-admission and network creation requests are denied. Invalid invitation returns no data. All 38 application tables have RLS enabled. Photos remain disabled in the reviewed artifact.

## Email blocker and bounded next action

Exactly one `/auth/v1/otp` request was attempted. It returned HTTP 422, `signup_disabled`. Supabase's Auth log confirms that its magic-link flow treated the unconfirmed account as needing signup. Immediately after that rejected request, both confirmation and recovery send timestamps were null. This was a rejection before SMTP delivery, not a demonstrated Resend delivery failure.

The original execution plan explicitly prohibits automatic retries. The owner separately approved **one existing-account confirmation request** through `/auth/v1/resend` with `type: signup`, the same approved email and exact callback. This endpoint verifies the existing account while leaving public signup disabled. That separately approved request was sent once and accepted with HTTP 200; no further email is authorized automatically.

Next: have the owner open the accepted confirmation link personally, verify `email_confirmed_at` through a read-only account check, then activate the already-approved one-use founder admission. Do not manually confirm email, weaken signup restrictions or create another account. If the alternative request fails, stop and report; do not automatically retry.

## Access instructions after confirmation succeeds

1. In Gmail, open the FamilyConnect message from `noreply@mail.howareweconnected.com`. Use its confirmation link in the browser where you intend to test; never share the link or its token.
2. The link should return to the exact draft address above. Tell the operator verification is complete so the verified-account admission check can finish. If the page says “Private beta approval required,” use “Check approval again” after admission is activated.
3. Enter your family network name and your own name, accept administrator responsibility, then choose “Create my network and become administrator.” This consumes the one-use founder permission.
4. Begin with your own profile, family-tree viewing and text-based features. Do not invite family members yet. Photo uploads remain unavailable until hosted processing is validated.
5. Once the account is confirmed, later sign-ins can use “Email me a sign-in link” at the draft address. Open each link on the device/browser you want to use. A separate mobile session needs its own sign-in; this execution did not send an additional mobile email.

Hosted security evidence: `output/hosted-beta/20261127/personal-hosted-security.json`; preservation/status: `personal-hosted-final-status.json`; deployed file verification: `personal-hosted-draft-verification.json`; responsive browser results: `hosted-browser-checks.json`. Real inbox receipt, authenticated callback and founder network creation are not yet verified.
