# Deployment and operational boundaries

Reviewed: [date]. Current authority: [explicit scoped request or none].

Record approved artifact types and target environments by role; omit sensitive endpoint values. Link build configuration and reviewed release records. Local source, tested artifacts and deployed artifacts are distinct states.

Before an operational action, establish exact authorization, artifact/revision, destination, timing, preservation safeguards, drift checks and recovery/rollback requirements. Prior approvals and backup waivers do not persist automatically. Inspect state before retrying uncertain operations under appropriate authorization.

Before a documentation push, verify destination branch and push/PR/deployment triggers. A publishing lock may not stop a build or preview deployment. Use only verified provider-specific suppression when applicable; stop if deployment would occur or authorization is unclear. Do not change global or hosting settings merely to bypass this gate.

Rollback must preserve legitimate data created after release. Distinguish pre-use reversal from post-use recovery. Link reviewed procedures; do not present old commands as an instruction to execute them now.
