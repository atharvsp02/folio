# Getting started

Choose the journey that matches what you want to evaluate. For the connected-App developer preview, use an Apps-enabled Host build and follow the [current author guide](connected-app-author-guide.md). The CLI recipe below (Protocol v0) is for basic internal Apps, not connected Protocol 7 Apps.

## Start a team workspace

You need Docker Compose and `openssl`. Copy `.env.example` to `.env`, and set a separate `openssl rand -hex 32` value for each required secret: `POSTGRES_PASSWORD`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `ENCRYPTION_KEY`.

```bash
docker compose up -d --build
docker compose run --rm doctor
docker compose run --rm smoke
```

Open `http://localhost:3000`. The first account becomes the workspace owner. Create a space and a task to confirm the workspace path. Use the [self-hosting guide](self-hosting.md) for HTTPS, backups, immutable image digests, and upgrades.

## Connect an AI client

Start a workspace first. Sign in as the person whose permissions the client should use, open **Settings → MCP Access**, and create a personal connection with the smallest suitable scope. Copy the generated endpoint and token into a client that supports streamable HTTP MCP and bearer headers; the endpoint is `https://<your-api-host>/api/mcp/v1`.

Ask the client to list your tasks or search visible workspace knowledge. A successful connection returns only data that the signed-in person may access. A write-enabled connection can change workspace data as you, within its scopes and your permissions. Employee approval policies apply to the governed agent paths, not every personal-client write. Vendor UI and custom-connector availability vary by client and account tier; follow the client-specific instructions shown in Settings.

## Build a Module

For a tracker with native records and views, start with [Build your first Module](tutorials/first-module.md). Install its `folio.module.json` in **Settings → Modules → Install local**. This path uses the Module CLI and does not require App Kit or the Apps feature flags.

## Build an internal App

An App package has a `folio.app.json` manifest and referenced Module files. Choose this flow when you need an App package and its installation lifecycle. See [Modules and Apps](modules-and-apps.md) if you are unsure which path fits.

This source/tarball path avoids assuming that `@folio/app-kit` is available from a public registry. Use a checkout matching the host release and Node.js 22.13+ with pnpm 11.10.0.

```bash
pnpm install
mkdir -p "$HOME/folio-artifacts"
pnpm --dir packages/app-kit pack --pack-destination "$HOME/folio-artifacts"
mkdir -p "$HOME/folio-apps/hello-workspace"
cd "$HOME/folio-apps/hello-workspace"
pnpm init
pnpm add --save-dev "$HOME/folio-artifacts/folio-app-kit-0.1.0-alpha.43.tgz"
pnpm exec folio app init
pnpm exec folio app check
pnpm exec folio app build
pnpm exec folio app doctor --url http://localhost:3001
pnpm exec folio app install-local --url http://localhost:3001
```

These commands use the published preview.147 and its App Kit `0.1.0-alpha.43`. Use the guide from the same release as your host.

The host API must have `FOLIO_APPS_ENABLED=true` and `FOLIO_APP_DEVELOPER_PAIRING_ENABLED=true`; the web build needs `NEXT_PUBLIC_FEATURE_APPS=true`. In **Settings → Apps**, an owner or admin creates the one-time developer pairing code; enter it when `install-local` prompts. For Protocol v0, a successful install stages and activates a Folio-rendered internal App. Open **Apps** and confirm its native navigation and Module view.

Connected Apps and bounded daily actions are an experimental path in preview.147. They require separate review, grants, bindings, activation, and additional operator flags. Follow the [connected App author guide](connected-app-author-guide.md) and [App Run operator guide](app-run-operations.md). Current protocols do not provide arbitrary custom UI or public portals.
