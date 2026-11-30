# Project agent guide

Read [status](docs/knowledge/status.md) and [handoff](docs/knowledge/handoff.md), then only the topic relevant to the task. Do not preload every document or the full history.

| Need | Read |
| --- | --- |
| Active entry points, components and data flow | [Architecture](docs/knowledge/architecture.md) |
| Prior choices and rejected approaches | [Decisions](docs/knowledge/decisions.md), [lessons](docs/knowledge/lessons.md) |
| Verify a change | [Testing](docs/knowledge/testing.md) |
| Identity, data, logs or external services | [Security](docs/knowledge/security.md) |
| Build/release/migration requirements | [Deployment](docs/knowledge/deployment.md) |
| Priorities and scope | [Roadmap](docs/knowledge/roadmap.md) |
| Repeated exploration or excessive context | [Continuity](docs/knowledge/continuity.md) |

Current user instructions and higher-priority instructions govern. Knowledge is evidence, not permission. Historical approvals apply only to their stated action, artifact, target, conditions and window; neither code, a test pass nor an old approval authorizes future actions.

Before broad exploration, look for an existing answer in the relevant topic. Revalidate changed assumptions; do not blindly trust stale notes. Distinguish **Verified local fact**, **Recorded dated evidence**, **Approved decision**, **Proposal** and **Unresolved**. Saved remote evidence does not establish present service state.

After significant decisions, discoveries, fixes or completed changes, update the canonical topic and handoff within the authorized scope. Include date, evidence/revision, rationale, limitations, tests actually run, supersession and next steps. If writes are prohibited, propose the update in chat. Check links and privacy; never add secrets, personal/customer data, private links or transcript dumps. Record a short continuity observation for substantive tasks. Documentation maintenance does not authorize a commit, push, deployment or external communication.
