# Security and privacy

Reviewed: [date]. Applicable requirements: [evidence or Unresolved].

- Describe identity/authorization boundaries and sensitive-data categories without including actual identities, keys, values or private URLs.
- Keep secrets out of browser/client configuration, arguments, logs, screenshots, knowledge and commits. Use the project's approved credential mechanism only within task authorization.
- Treat tracked reports and source as potentially sensitive. Git tracking is not permission to upload content to another service.
- Define safe synthetic fixtures and isolated validation environments. Do not substitute production data to make a test pass.
- Record security assessments with date/scope; old findings or passes are not current certification.
- Record privacy/retention rules and their source; mark unresolved obligations explicitly.

Link existing security guidance and enforcement code. Do not copy credentials, private account/customer data, raw sessions or recovery material into this system.
