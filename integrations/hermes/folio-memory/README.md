# Folio memory provider for Hermes

> **Release-specific compatibility:** use this integration only when the selected Folio release's integration manifest and certificate identify it as compatible. A source checkout by itself is not certification. See [Folio's current product status](https://github.com/atharvsp02/folio/blob/master/docs/product-status.md).

This adapter uses Hermes's native `MemoryProvider` contract. Folio remains the
canonical company wiki; Hermes keeps its normal local `MEMORY.md` and `USER.md`.

Install the directory as `$HERMES_HOME/plugins/folio-memory`, set
`memory.provider: folio-memory`, and configure:

- `FOLIO_MCP_URL=https://your-folio.example/api/mcp/hermes/v1`
- `FOLIO_MCP_TOKEN=<employee-specific token>`

The provider automatically recalls scoped Folio wiki context before turns,
records a concise turn receipt after responses, and mirrors explicit Hermes
memory writes into an employee-owned Folio wiki page. Verified shared knowledge
is promoted with Folio's existing `memory_update` approval flow.

Agent Channel prompts carry a bridge-owned primary-evidence envelope. For a
message event, the provider passes its space and triggering message to
`platform_context` and performs its automatic recall against channel-relevant
Knowledge before the employee considers broader workspace context. Markers
embedded later in workplace text are ignored.

Hermes must be upgraded to a version whose memory-provider discovery supports
user or packaged providers before certification. The currently audited v0.16.0
runtime is not the production baseline.
