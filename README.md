<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/brand/folio-wordmark-on-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="apps/web/public/brand/folio-wordmark-on-light.png" />
    <img src="apps/web/public/brand/folio-wordmark-on-light.png" alt="Folio" width="240" />
  </picture>

  <h3>Where humans and agents work together.</h3>

  <p>
    <a href="https://github.com/atharvsp02/folio/actions/workflows/ci.yml"><img src="https://github.com/atharvsp02/folio/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
    <a href="#project-status-and-limitations"><img src="https://img.shields.io/badge/status-alpha-f59e0b.svg" alt="Status: Alpha" /></a>
  </p>

  <p>
    <a href="https://github.com/atharvsp02/folio">GitHub</a> ·
    <a href="docs/getting-started.md">Getting started</a> ·
    <a href="docs/self-hosting.md">Self-hosting guide</a> ·
    <a href="docs/tutorials/first-workspace.md">Tutorials</a>
  </p>
</div>

---

Folio is a self-hostable, open-source workspace where people and AI agents share chat, tasks, knowledge, calendar context, approvals, and action history.

Capture a team discussion into knowledge, ask **Folie AI** to propose a task using that context, review and approve the proposal, and keep the agreed details in the resulting task.

![Folio landing page](docs/assets/repository/hero.png)

## Try one workflow

- [Set up your first workspace](docs/tutorials/first-workspace.md)
- [Ask Folie for a task and approve it](docs/tutorials/first-agent-action.md)
- [Connect a personal AI client](docs/tutorials/first-mcp-connection.md)
- [Build a small vendor Module](docs/tutorials/first-module.md)

## The core loop

1. **Capture the discussion.** Save useful decisions and references in Knowledge with links back to their source conversation.
2. **Ask Folie for a task.** With an AI provider configured, Folie uses workspace context to propose the title, owner, dates, and description.
3. **Review and approve.** Folie's chat requests wait for your approval; inspect the proposed details before approving. Workspace trust levels apply to Folie's approved plans and background work, and each agent employee has its own trust tier.
4. **Keep the agreed details.** The task stores the approved content, and governed agent actions record approval history and immutable execution receipts.

**Personal MCP connections use a separate authority model.** Claude, Codex, ChatGPT, and HTTP MCP clients act as the authorizing user within their granted scopes and workspace permissions. See [MCP access and agents](docs/self-hosting.md#mcp-access-and-agents).

![A live Folio dashboard](docs/assets/repository/dashboard.png)

## What ships today

### A workspace people can use normally

- Multi-workspace open signup (`FOLIO_MULTI_WORKSPACE=true`) so each visitor or team can create an isolated workspace as owner, plus invite-only member onboarding
- Real-time chat with spaces, DMs, threads, mentions, reactions, file uploads, and rich text
- Task management with Board, Table, Timeline, Calendar, and personal views
- Markdown notes, company knowledge, space memory, decisions, procedures, references, and knowledge graph views
- Native calendar events plus read-only ICS calendar subscriptions
- Dashboard, inbox, notifications, people, teams, roles, and profile settings in dark and light themes

### A work record agents can use safely

- Built-in **Folie AI** workflows for workspace Q&A and human-reviewed action drafts
- Personal MCP access for Claude, Codex, ChatGPT, and streamable HTTP MCP clients
- Agent employees that participate in spaces, receive assignments, and call scoped Folio tools
- Native task, message, knowledge, note, calendar, member, team, and context-packet tools
- Approval queues, trust tiers, token scopes, revocation, activity history, and execution receipts
- Provider-neutral AI routing: OpenAI, Anthropic, OpenRouter (including `:free` and BYOK models), OpenAI-compatible endpoints, and self-hosted Ollama

Folio works completely normally with AI disabled — chat, tasks, notes, knowledge, calendar, people, and teams stay ready out of the box without any AI keys.

### Extensible Modules and Apps

Modules add domain records, relationships, and native views on top of the shared workspace substrate, starting with the bundled **Contacts** module. See [Modules and Apps](docs/modules-and-apps.md), [Folio, App Kit and domain App boundaries](docs/app-boundaries.md), and the [connected App author guide](docs/connected-app-author-guide.md).

## Product surfaces

### Chat keeps the source conversation attached

Chat combines human messaging, threads, structured mentions, knowledge capture, and `@Folie` proposals in one place.

![Folio chat](docs/assets/repository/chat.png)

### Tasks turn context into accountable work

Projects support Board, Table, Timeline, and Calendar views, along with priorities, due dates, subtasks, dependencies, activity diffs, and agent drafts.

![Folio task table](docs/assets/repository/tasks-table.png)

### Knowledge becomes durable team memory

Separate transient chat from durable concepts, entities, decisions, procedures, preferences, and facts indexed for scoped semantic search.

![Folio knowledge](docs/assets/repository/knowledge.png)

### Connect the AI app you already use

Manage personal AI clients from **Settings → Personal AI connections** with explicit scopes, boundary inheritance, and one-click revocation.

![Folio connections](docs/assets/repository/connections.png)

## Why Folio is different

| Traditional stack | Folio |
|---|---|
| Chat, tasks, docs, calendar, and AI live in separate products | One work record connects discussion, assigned work, durable memory, and agent actions |
| Context is copied into external AI chats manually | Agents retrieve permission-aware context via MCP or native tools |
| Agent writes are invisible or bypass workspace permissions | Proposed writes wait for approval and record execution receipts |
| AI is locked into a single model vendor | Switch between OpenAI, Anthropic, OpenRouter, or self-hosted Ollama |

## Quick start (local development)

Requirements: Node.js 22.13+, the `pnpm` version pinned in `package.json`, and Docker (for PostgreSQL 16 with `pgvector`).

```bash
git clone https://github.com/atharvsp02/folio.git
cd folio
pnpm install
cp .env.example .env
# Generate and paste POSTGRES_PASSWORD, JWT_SECRET, JWT_REFRESH_SECRET, and ENCRYPTION_KEY in .env
```

Start PostgreSQL in Docker, initialize the schema once, and run the web & API dev servers:

```bash
docker compose up -d postgres
pnpm db:push-full
pnpm db:seed
pnpm dev
```

*(If your `.env` sets `FOLIO_POSTGRES_PORT=55432` instead of `5432`, also set `POSTGRES_PORT=55432` in `.env` or run `POSTGRES_PORT=55432 pnpm dev`.)*

- **Web app:** `http://localhost:3000`
- **API:** `http://localhost:3001`

### Running with full Docker Compose

For a containerized run (fresh database first time):

```bash
docker compose up -d
```

On restarts after initial setup, start Postgres and the app container without re-running `init`:

```bash
docker compose up -d postgres
docker compose up -d --no-deps folio
```

See the [Self-hosting guide](docs/self-hosting.md) and [Getting started guide](docs/getting-started.md) for production overlays, backups, and HTTPS deployment.

## Architecture

```text
folio/
|-- apps/
|   |-- web/       Next.js 16, React 19, Tailwind CSS v4, TipTap
|   `-- api/       Hono, Socket.IO, PostgreSQL job workers, agent and MCP runtime
|-- packages/
|   |-- app-kit/   Author Kit for Modules and Apps
|   |-- db/        PostgreSQL 16, pgvector, Drizzle ORM and migrations
|   |-- mcp/       Shared MCP protocol support
|   `-- shared/    Shared types, schemas, and constants
|-- modules/       Bundled modules (Contacts)
|-- docker-compose.yml
`-- pnpm-workspace.yaml
```

| Layer | Technology |
|---|---|
| Web | Next.js 16, React 19, TypeScript, Tailwind CSS v4, TipTap |
| API | Hono on Node.js |
| Data | PostgreSQL 16, pgvector, Drizzle ORM |
| Realtime | Socket.IO in-process |
| Jobs | PostgreSQL `job_queue` and in-process workers |
| Auth | Email/password (`bcrypt`), JWT access tokens, refresh tokens |
| AI | Provider-neutral routing (OpenAI, Anthropic, OpenRouter, Ollama) + MCP |
| Storage | Local disk with R2-compatible paths |
| Monorepo | pnpm workspaces |

## Project status and limitations

Folio is currently an **alpha** suited for technical evaluation, internal dogfooding, and controlled pilots ([current availability map](docs/product-status.md)).

Important current notes:

- Self-hosted deployments default to open multi-workspace signup (`FOLIO_MULTI_WORKSPACE=true`), creating an isolated workspace per account; set `FOLIO_MULTI_WORKSPACE=false` for a single-workspace install.
- Versioned database upgrades are supported from `v0.2.0-preview.1` forward.
- Native Google, Slack, Gmail, and GitHub OAuth connectors are not bundled in core self-hosted v1; use read-only ICS feeds for calendar subscriptions and connect external tools via MCP or agent runtimes.
- Action budgets depend on `max_daily_actions` and circuit-breaker limits rather than external provider spend tracking.

Operational support boundaries are documented in [docs/self-hosted-v1-contract.md](docs/self-hosted-v1-contract.md).
