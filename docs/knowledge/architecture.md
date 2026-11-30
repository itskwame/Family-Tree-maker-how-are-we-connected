# Application architecture

**Verified (local source), 2026-11-30, baseline `d1806d5`.** These are source relationships, not claims about current hosted configuration.

## Execution surfaces

| Surface | Entry/configuration | Boundary |
| --- | --- | --- |
| Current family application | [phase6.html](../../phase6.html), [main.jsx](../../src/phase6/main.jsx) | React SPA with local screen state, not the legacy React Router route tree |
| Local demo | [vite.phase6.config.mjs](../../vite.phase6.config.mjs), `npm run dev` | UI port 5176; isolated API 55321; build-time demo flag; output `dist-phase6` is not a release |
| Tree/print prototype | [vite.prototype.config.mjs](../../vite.prototype.config.mjs), [FamilyPrototype.jsx](../../src/family/FamilyPrototype.jsx) | UI port 5174; fictional fixtures; output `dist-family-prototype`; never publish as real family data |
| Release build | [vite.config.js](../../vite.config.js), [vite.release.config.mjs](../../vite.release.config.mjs), [release-config.mjs](../../scripts/release-config.mjs) | Same Phase 6 entry; explicit reviewed environment; demos off; no automatic public-directory copy |
| Legacy app | [src/App.jsx](../../src/App.jsx), `src/pages/`, `src/lib/` | Historical route/auth/feed experiments; do not edit these expecting a Phase 6 release change |

Node >=22, Vite, React, Supabase JS, ELK/d3 and SVG/PDF export tools are declared in [package.json](../../package.json). Do not add a framework to solve documentation or continuity problems.

## Feature routing

| Concern | Primary source |
| --- | --- |
| Session, invitation preview, explicit claim, screen selection | [main.jsx](../../src/phase6/main.jsx) |
| Environment validation and RPC access | [runtime.mjs](../../src/phase6/runtime.mjs), [client.js](../../src/phase6/client.js) |
| Callback restoration before Supabase reads Auth fragments | [invitation-callback.mjs](../../src/phase6/invitation-callback.mjs), imported by client |
| Beta admission / separate one-use founder flow | [BetaOnboarding.jsx](../../src/phase6/BetaOnboarding.jsx) |
| Passwordless UI | [EmailLinkAuth.jsx](../../src/phase6/EmailLinkAuth.jsx) |
| Person/relative entry | [Builder.jsx](../../src/phase6/Builder.jsx) |
| Individual/group invitations, general recommendation | [Growth.jsx](../../src/phase6/Growth.jsx), [InvitationRequests.jsx](../../src/phase6/InvitationRequests.jsx), [invitation-delivery.js](../../src/phase6/invitation-delivery.js) |
| Home, posts, photos and private conversations | [Social.jsx](../../src/phase6/Social.jsx) |
| Return prompts and opt-in measurements | [Engagement.jsx](../../src/phase6/Engagement.jsx), [engagement-model.mjs](../../src/phase6/engagement-model.mjs) |
| Family business directory | [Businesses.jsx](../../src/phase6/Businesses.jsx) |
| Snapshot-to-tree mapping | [graph-adapter.mjs](../../src/phase6/graph-adapter.mjs) |
| Relationship evidence, layout, rendering, print | `src/family/relationships.js`, `graph.js`, `layout.js`, `layout-client.js`, `layout.worker.js`, `Scene.jsx`, `export.js`, `premium.js` |

## Trust and data flow

Browser -> `client.js` public RPC wrappers (`rpc`, `act`/`fc_action`) -> PostgreSQL authorization and RLS. The browser never receives service credentials. `familyconnect` tables are not an invitation to expose a direct Data API schema.

Individual/group invitation -> Auth verification -> authorized explicit existing-profile claim -> appropriate contributor membership -> personal connection discovery. Separate-network creation requires explicit founder admission and self-confirmation; a recommendation link grants neither family access nor founder permission.

Browser invitation requests -> [invitation handler](../../server/invitation-handler.mjs) via [Netlify adapter](../../deployment/netlify/functions/invitations.mjs) -> validated database intent / durable delivery state -> Auth email transport. Recipient and redirect derive from validated server state; uncertain sends cannot be blindly retried.

Browser photo preparation -> [media handler](../../server/media-handler.mjs) via [upload adapter](../../deployment/netlify/functions/upload.mjs) -> server image processing -> private storage / authorization checks. Client resizing is not the security boundary. Maintenance source exists; existence does not mean a scheduled job is enabled.

Current migration source: [local/phase6/supabase/migrations](../../local/phase6/supabase/migrations). `supabase/migrations` contains legacy history; `migration-review/hosted-beta` contains historical reviewed copies. Hosted ledger also includes the reviewed legacy quarantine. Do not concatenate or apply directories as a deployment procedure. For an RPC change, search its exact name in source migrations and tests rather than reading every SQL file.
