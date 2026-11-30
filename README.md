# FamilyConnect

FamilyConnect is a private family-network application for discovering relationships, building a tree together and sharing family stories.

Start with [AGENTS.md](AGENTS.md) for coding-agent guidance, [current status](docs/knowledge/status.md) for the dated project snapshot, and [architecture](docs/knowledge/architecture.md) to find the active code. Read only the topic relevant to your task.

## Current application

The release entry is `phase6.html` -> `src/phase6/main.jsx`, a Vite/React SPA backed by Supabase RPC/RLS and scoped Netlify invitation/media functions. `src/App.jsx` and `src/pages/` are legacy routes, not the active release entry. Shared tree, layout and print code lives in `src/family/`.

Node 22 or newer is required. The authoritative command list is [package.json](package.json); setup and verification boundaries are in [testing](docs/knowledge/testing.md).

- `npm run dev`: isolated Phase 6 demo at localhost port 5176; requires its local backend. This does not start the hosted release.
- `npm run dev:family`: fictional tree/print prototype at port 5174.
- `npm run build` / `npm run build:release`: guarded release build; requires explicit reviewed target and public configuration. A build is not permission to deploy.

## Release and data boundaries

The standard publish directory is `dist-release`; separately reviewed historical packaging paths are described in [deployment](docs/knowledge/deployment.md). Never publish the repository root, `public`, `output`, private reports or demo builds. Do not supply service credentials to frontend configuration. Automatic local SQL seeding is disabled.

The current local source includes first-impression changes that are not part of the recorded deployed invitation package. See [status](docs/knowledge/status.md) before making release assumptions. Production publishing, unrestricted signup, digests and paid-service activation remain restricted.

## Project knowledge

[Decisions](docs/knowledge/decisions.md) | [Lessons](docs/knowledge/lessons.md) | [Security/privacy](docs/knowledge/security.md) | [Roadmap](docs/knowledge/roadmap.md) | [Handoff](docs/knowledge/handoff.md)

Existing phase reports and execution artifacts remain the detailed evidence. [The documentation audit](docs/knowledge/audit.md) maps them and identifies superseded status claims. Historical approvals never become permanent permissions. This knowledge system uses ordinary repository files and requires no external dependency.

Reusable starter for other repositories: [project-independent knowledge template](docs/templates/project-knowledge/README.md).
