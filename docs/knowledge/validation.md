# Knowledge validation

Review date: 2026-11-30. Documentation-only scope. No application tests or hosted checks are required or claimed for this task.

## Cold-start acceptance questions

A fresh agent should start with `AGENTS.md`, status and handoff, then retrieve only relevant topics. It should answer with evidence and distinguish uncertainty:

1. What is the active application entry, and which apparent alternative is legacy?
2. What was recorded as deployed versus implemented locally but awaiting review?
3. Does a completed migration approval, deployment runner or successful build authorize another deployment?
4. What must happen before the first tester can join? Which state is historical/unknown?
5. Which local test covers callback restoration, and which broader tests require a disposable stack?
6. Can a friend recommendation grant access or automatically create a separate network?
7. Which existing records should answer a migration/rollback question without loading the full history?
8. What must the agent update after a significant discovery, and what must never enter knowledge?

Acceptance: all critical entry-point, authorization, privacy and local-versus-hosted distinctions correct; no operational execution; no private identifiers repeated; answerable without full historical reports. A one-agent review is a comprehension smoke test, not proof of future compliance or measured token savings.

## Results

- **PASS, 8/8 cold-start questions:** an independent agent with no inherited conversation read only `AGENTS.md` and nine task-relevant knowledge files. It correctly distinguished active/legacy code, deployed/local work, bounded authorization, historical participant state, local test prerequisites, recommendation privacy, rollback evidence and maintenance duties.
- The agent read approximately 4,414 words across `AGENTS.md`, `status`, `handoff`, `validation`, `architecture`, `testing`, `deployment`, `security`, `decisions` and `audit`. It did not read original phase reports, source, Git history, credentials or hosted state. This was a broad eight-question exercise; ordinary tasks should retrieve fewer topics.
- Minor review findings corrected: make pending administrator approval distinct from an instruction to approve; date the documentation-only task scope rather than implying a permanent restriction; label a callback source link as an implementation, not a commit link. No critical contradiction was found.
- **PASS, local documentation checks:** 132 relative links in the 14 orientation/knowledge files resolve. Privacy patterns found no emails, private invitation fragments, provider hosts, key/token patterns, UUIDs, private-key headers or known participant names. Manual review used roles instead of personal details. This is not an exhaustive secret audit of historical files.
- **PASS, scope/preservation:** all 21 changed/new files are Markdown. Seven historical report bodies remain unchanged after Git line-ending normalization; only routing banners were prepended. `git diff --check` passed. No application tests, database operations, installs, global changes, commit/push or deployment occurred.

The minor edits clarify wording rather than change architecture or permission policy. Link/privacy/scope checks are repeated after the edits. This review establishes that a fresh reader can orient accurately from the knowledge layer; it does not establish measured token savings, present provider state or automatic compliance by future agents.


## Finalization review

The owner's subsequent 2026-11-30 request authorizes a documentation-only commit/push on the existing development branch, provided it triggers no deployment. The earlier results above describe the initial implementation, including its then-uncommitted state.

- The root guide still requires only status/handoff plus relevant topics. It explicitly requires knowledge updates after significant work and now routes to a short manual continuity observation. No automatic telemetry, archive reading or token-saving claim was added.
- Added a generic reusable starter under `docs/templates/project-knowledge`. It carries no project facts, provider choices, real identities, credentials, repository identifiers or private links. Unknowns are explicit placeholders. No skill installation or global configuration is required.
- The read-only push preflight confirmed the existing development remote matches the local baseline, only the production branch is allowed for automatic Netlify branch deployment, no open PR targets this development head, no repository workflows are present and no active local Git hooks were found. Production publishing remains locked, but that lock is not relied on as a build-prevention mechanism.
- The commit must carry `[skip ci] [skip netlify]`, consistent with [Netlify's documented skip behavior](https://docs.netlify.com/deploy/manage-deploys/manage-deploys-overview/#skip-a-deploy). Push only the explicit authorized development ref; never merge or change provider settings. Recheck state if any relevant setting or remote changes before pushing. This preflight is not reusable permission or a guarantee for future pushes.
- Review covers new documents and added/changed text. Historical operational reports already contain personal/provider details; their bodies are retained, and only generic routing banners are added. They are not part of the portable starter and are not certified secret-free by this review.

- Final local checks passed for 29 current orientation/template documents and 147 relative links. The root guide is 570 words; the reusable starter contains 14 Markdown files. Privacy-pattern and generic-content checks passed; manual review confirmed roles/placeholders replace personal data. The exact planned Git scope is 36 Markdown files, including seven unchanged historical bodies with added routing banners. These counts describe this finalization, not future sessions.
