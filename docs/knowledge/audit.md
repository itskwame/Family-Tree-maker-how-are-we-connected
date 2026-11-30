# Documentation and history audit

Completed 2026-11-30 against `d1806d5`, using local source, Git metadata and saved reports only. No provider refresh, credential-store read or database inspection. The audit is targeted, not a full secret scan or line-by-line certification of all historical artifacts.

## Reconciliation and authoritative routing

| Existing information | Finding | Resolution |
| --- | --- | --- |
| Root README describes legacy router/main entry and browser-only behavior | Outdated for the current Phase 6 release and deployed server functions | Replace orientation with links to current architecture/testing; source/config is authoritative for active entry |
| `deployment/README.md` says nothing deployed | Historical candidate status, superseded by hosted update/invitation release evidence | Add historical banner; preserve packaging rationale |
| `migration-review/hosted-beta/README.md` and old preparation requests say migration blocked/unapproved | Historical gates, later completed for exact approved packages | Add banner; follow dated execution records, never execute the candidate copies automatically |
| `HOSTED-RECOVERY-RUNBOOK.md` says no backup available | Superseded by protected recovery proof and refreshed capture records | Add banner; retain credential/security safeguards, not old status as a current assertion |
| `HOSTED-MANUAL-BACKUP-STATUS.md` has 22 versus 21 checks | Its November 27 refresh explicitly corrects the old count to 21 | Use corrected refresh; no fresh backup verification claimed |
| `HOSTED-PERSONAL-DEPLOYMENT-RESULT.md` mixes a founder update with older pending verification | Accumulated history, not a coherent current snapshot | Add banner; use current sanitized status for orientation; participant details remain outside knowledge |
| `LAUNCH-READINESS.md`, phase and cost reports | Useful dated evidence, but local-only/blocked claims are not global current state | Add readiness banner and route historical reports by feature; retain unresolved operational/human gaps |
| Invitation approval manifest says approval not granted | Review-time artifact predates subsequent approval/execution | Keep unchanged for provenance; reconcile with `15c21c7` and execution records, not a manifest flag alone |
| Current source versus frozen invitation release | Current source includes later local UX; release manifest identifies older deployed bytes | Explicit distinction in status/deployment; no implied deployment of HEAD |
| Multiple report/rollback copies and generic Git commit names | Repetition and weak discoverability; not evidence that files are safe to delete | Keep artifacts; central routing avoids repeated full-history exploration |

## Development history map (read only for the relevant feature)

| Milestone | Meaning / retained evidence |
| --- | --- |
| 2025 legacy site through March 2026 React transition | Historical routes and schema; `1bc35a6`, `a7bcff8`; not the current release entry |
| Phase 2 / 2B | Tree relationships, shared scene/export, portraits and print validation: [Phase 2](../../PHASE-2.md), [2B](../../PHASE-2B.md) |
| Phase 3 / 4 | 100/300-person fictional scale, geometry, mobile/print limits: [Phase 3](../../PHASE-3.md), [4](../../PHASE-4.html) |
| Phase 5 | Premium print feasibility/visual validation, not monetization evidence: [report](../../PHASE-5.html) |
| Phase 6 / 6B | Isolated backend, authorization, invitation/reveal and guided builder: [6](../../PHASE-6-REPORT.html), [6B](../../PHASE-6B-REPORT.html) |
| Phase 7 / businesses | Social, messaging, private media and scoped directory: [7](../../PHASE-7-REPORT.html), [business](../../BUSINESS-DIRECTORY-REPORT.html) |
| November cost/recovery work | Safeguards, isolated restoration and cutover preparation: [cost review](../../COST-READINESS-REVIEW.html), [backup status](../../HOSTED-MANUAL-BACKUP-STATUS.md) |
| November 27 initial hosted transition | Exact migration and personal-test execution: [migration result](../../HOSTED-MIGRATION-RESULT-20261127.md), [deployment result](../../HOSTED-PERSONAL-DEPLOYMENT-RESULT.md) |
| `7795ed2` | Invitation callback preservation and onboarding-policy record |
| `ef54dba` | Reviewed invitation-only changes and preservation rehearsals |
| `15c21c7` | Approved invitation rollout recorded; additional local UX prepared for review |
| `d1806d5` | Saved read-only onboarding evidence refreshed; no claim about current live state |

The small knowledge set is the navigation/current-summary layer, not a replacement for code, immutable manifests, tests or approval evidence. Retain original reports; change status summaries when facts change. Some historical files contain personal/provider details: do not bulk load, publish or ingest them into an external tool.
