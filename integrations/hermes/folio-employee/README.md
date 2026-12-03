# Folio employee plugin for Hermes

> **Release-specific compatibility:** use this integration only when the selected Folio release's integration manifest and certificate identify it as compatible. A source checkout by itself is not certification. See [Folio's current product status](https://github.com/atharvsp02/folio/blob/master/docs/product-status.md).

Install under `$HERMES_HOME/plugins/folio-employee` and enable the plugin. It
uses Hermes hooks and registers four narrow Folio workspace tools for governed
attachment reads, reviewed workspace-plan imports, and reviewed document
sharing. Those tools inject the authenticated employee identity and delegate to
Folio's existing MCP server; they do not replace Hermes core tools, planning,
delegation, browser, terminal, memory, or general MCP support.

The plugin also registers the read-only `folio-employee:runtime` skill. The
bundled `folio-platform` adapter auto-loads it into each new Folio session so a
stock Hermes installation receives Folio assignment and tool-outcome rules
without any Hermes source patch.

Required environment: `FOLIO_MCP_URL`, `FOLIO_MCP_TOKEN`, and
`FOLIO_EMPLOYEE_SLUG`. Optional `FOLIO_EMPLOYEE_POLICY_JSON` can set:

```json
{
  "allow_external_writes": false,
  "forbidden_tools": [],
  "budgets": { "max_tool_calls": 100 },
  "assignment": { "outcome": "Research and report", "deadline": null }
}
```

External writes default to blocked until an assignment policy allows them.
The plugin reports only bounded, credential-redacted summaries to Folio.
