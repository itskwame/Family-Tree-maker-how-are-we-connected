# Reusable project knowledge starter

A dependency-free documentation scaffold for a software repository. Copy this directory's contents into a target repository only when documentation changes are authorized. This starter contains no application facts; bracketed fields require evidence or an explicit `Unresolved` label.

## Apply to a project

1. Inspect existing agent instructions, documentation, source entry points, tests, Git milestones and authorization records. Do not open credential stores or contact production to fill gaps.
2. Merge the guide into an existing `AGENTS.md`; never replace existing instructions blindly. Merge the small `CLAUDE.md` pointer if that file exists. Other agents can be instructed to read `AGENTS.md`.
3. Populate `docs/knowledge/status.md` and `handoff.md` first. Fill the other topics only with task-relevant facts and evidence links; use existing authoritative documents instead of duplicating them. Combine or remove unused topics and update the routing table.
4. Replace bracketed fields, mark unknowns unresolved, and distinguish implemented, tested, released and proposed work. Keep dated historical approvals bound to their original scope.
5. Check relative links, privacy, instruction conflicts and the diff. Test cold-start comprehension without giving the reviewer the full project history. A separate agent is optional and needs authorization in environments that restrict delegation.
6. Commit/push only when authorized; inspect deployment triggers first. No provider-specific skip mechanism is assumed by this starter.

## Adaptation prompt

> Establish project continuity using this scaffold. Audit existing evidence, merge concise agent guidance, link task-specific knowledge, distinguish facts/decisions/proposals/unknowns, and record supersession. Make documentation changes only. Exclude secrets and personal/customer data. Do not install dependencies, change global settings, contact production, alter functionality or deploy. Report gaps and validate the guide before any separately authorized commit/push.

## Keep it small

Use one canonical home for each fact. Read status and handoff at startup, then only relevant topics. Add a short continuity observation after substantive work. Review patterns after five development tasks rather than collecting full sessions. This system relies on agent/user maintenance; it runs no background process and guarantees neither compliance nor savings.
