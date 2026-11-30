# Testing and validation

**Verified command routing, 2026-11-30, baseline `d1806d5`.** Commands below are references for authorized implementation tasks, not a request to run them during documentation work. Inspect the script and its target first. `package.json` has named suites, not one universal `npm test` gate.

| Change | Focused starting check | Requirements / side effects |
| --- | --- | --- |
| Relationship/layout/print logic | `npm run test:family` | Node engine/geometry tests; fictional data |
| Auth callback | `node --test scripts/test-invitation-callback.mjs` | Pure callback test; synthetic fragments |
| Invitation broker | `node --test scripts/test-invitation-broker.mjs` | Mocked transport; no real email |
| Engagement/growth model | `npm run test:growth:models` | Local model checks; inspect output-writing behavior |
| Release separation | `npm run test:release-boundary` | Local configuration assertions; writes dated JSON evidence |
| Landing/sharing/recovery UI | `node scripts/review-first-impression.mjs` | Vite + installed Chrome/Playwright, port 5296; backend intercepted; writes screenshots and reports |
| Customer experience / Family Home layout | `node scripts/review-customer-experience.mjs` | Local Vite port 5297, installed Chrome/Playwright; synthetic intercepted backend, external traffic blocked, no env-file loading; desktop/mobile screenshots under `output/customer-experience` |
| Local invitation policy/integration | `node scripts/test-invitation-policy-local.mjs`; concurrency/UI companions | Requires disposable beta-final Docker/Supabase stack; mutates synthetic records; UI suite starts temporary Auth container and sends local Mailpit messages |
| Phase 6/6B/7, business or media | Corresponding named scripts in [package.json](../../package.json) | Local database/media/browser dependencies vary; read guards and cleanup before running |
| Historic tree browser/print scenarios | `npm run test:family:browser` / `test:family:premium` | Prototype config, browser and fixtures; not a substitute for current-app onboarding tests |

## Environment distinctions

- Phase 6 demo: `local/phase6`, API 55321 / database 55322, UI 5176. Automatic SQL seeding is disabled; seed/demo scripts mutate local data and are not routine tests.
- Clean release verification: `local/clean-audit`, API 56321 / database 56322, UI 5186. Preparation creates a separate disposable stack; never substitute a hosted or development database.
- Beta-final invitation/growth checks: `local/beta-final`, API 60321, guarded by [beta-final-local.mjs](../../scripts/beta-final-local.mjs). This directory is ignored and may not exist on a fresh clone. Do not bypass its linked-project, identity or localhost guards to make a test run.
- Offline recovered-copy rehearsals: network-isolated database with no published ports and protected data. They are not synthetic fixtures; separate authorization/custody applies.
- Anything named `hosted`, `deploy`, `send`, `apply`, `restore`, `rehearse` or `prepare` must be inspected for real side effects. A script's existence or a misleading test name is not authorization.

## Evidence standard

Record the source revision/diff, actual command, environment, pass/fail, output location and what remains untested. Separate mocked, synthetic local, recovered-copy and hosted results. Historical reports must not be re-dated as current tests. Browser automation timing is not human usability or demand.

For documentation-only changes, inspect links, contradictions, privacy, scope and fresh-agent comprehension. Do not start databases, install dependencies, refresh provider state or rerun application suites solely for a documentation change.

Prior evidence: [invitation suite summary](../../output/invitation-policy/local/validation-summary.json), [local presentation tests](../../output/first-impression/presentation-tests.json), [synthetic invitation UI tests](../../output/first-impression/ui-tests.json). These are saved passes, not tests run in this task.
