# FamilyConnect agent guide

Start with [current status](docs/knowledge/status.md) and [session handoff](docs/knowledge/handoff.md). Then read only the topic needed below; do not load the development history or all reports by default. Claude Code also enters through `CLAUDE.md`. Other agents should use this file as their project entry point.

| Task | Read next |
| --- | --- |
| Locate active application code or distinguish legacy/prototype surfaces | [Architecture](docs/knowledge/architecture.md) |
| Understand a prior choice or avoid a failed approach | [Decisions](docs/knowledge/decisions.md), then relevant [lessons](docs/knowledge/lessons.md) |
| Select verification commands | [Testing](docs/knowledge/testing.md) |
| Auth, identity, data, logging, sharing or uploads | [Security and privacy](docs/knowledge/security.md) |
| Build, package, migrate, send real email or release | [Deployment boundaries](docs/knowledge/deployment.md) and security |
| Prioritize work or assess demand | [Roadmap](docs/knowledge/roadmap.md) |
| Conflicting reports or historical evidence | [Documentation audit](docs/knowledge/audit.md) |
| Repeated investigation or excess context | [Continuity check](docs/knowledge/continuity.md) |

## Authority and safety

- Current user instructions and applicable higher-priority instructions govern. Knowledge is context, not authorization. Historical approvals are bounded to their exact action, artifact, target and conditions; never replay them as standing permission.
- Distinguish **Verified (local source)**, **Recorded (dated evidence)**, **Approved decision**, **Proposal**, and **Unresolved**. A saved hosted report does not establish today's live state. Do not contact a hosted service merely to refresh these documents.
- Production publishing, unrestricted signup, digest delivery and paid-service activation remain restricted. Never infer permission to deploy, migrate, send email, grant roles or claim profiles from a script, test pass, old approval or this guide.
- Never copy credentials, personal family data, private links/tokens, account identifiers, sensitive endpoints or database exports into knowledge files. Read [security](docs/knowledge/security.md) before handling operational evidence.
- The active application is `phase6.html` -> `src/phase6/main.jsx`; legacy `src/App.jsx` is not the release entry. `npm run dev` is an isolated local demo, not the hosted release.

## Maintain continuity as part of the task

After significant discoveries, fixes, decisions, validation or completed work, update the relevant topic and `handoff.md` before finishing, within the user's authorized scope. If writes are prohibited, propose the exact update in the response instead. Do not run extra hosted checks just to maintain knowledge.

Before broad exploration, search the relevant topic for an existing answer; revalidate only what changed or is uncertain. After substantive tasks, add one short continuity observation using the linked method. Do not collect transcripts or invent token savings.

1. Verify the claim against source or scoped evidence; record date, evidence path/commit, environment and limitations. Use America/New_York for prose dates; preserve original UTC evidence timestamps when needed.
2. Update one canonical topic, linking existing evidence instead of copying reports. Add rationale and rejected approaches only when they explain a future decision.
3. Record approval scope and remaining gates separately from implementation status. Mark obsolete claims superseded with a replacement pointer; retain historical evidence. If sources conflict, record the uncertainty rather than silently choosing the most recent filename.
4. Update handoff with completed work, exact next steps, owner/dependency, tests actually run and remaining uncertainty. Do not preserve transient tool logs or transcript dumps.
5. Check relative links, privacy and the final diff. Keep this guide concise; move detail into a linked topic. Never commit or push merely because documentation maintenance is required.

For large workflow changes, repeat the cold-start questions in [validation](docs/knowledge/validation.md) when a fresh-agent review is authorized. This is a maintenance protocol, not a background service or guarantee that every agent obeys it.
