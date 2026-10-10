import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AGENT_TOOLS, ACTION_TOOLS } from '../src/lib/agent-tools.js';
import { ALL_TOOLS, READ_ONLY_TOOLS, toolSchemas } from '../src/lib/mcp-tools/index.js';

for (const name of ['native_mentions_search', 'native_mentions_resolve']) {
  test(`Folie and employee MCP both discover the ${name} read adapter`, () => {
    const folie = AGENT_TOOLS.filter(tool => tool.name === name);
    const employee = toolSchemas.filter(tool => tool.name === name);
    assert.equal(folie.length, 1, 'Folie must see exactly one callable adapter');
    assert.equal(employee.length, 1, 'Employees must see exactly one callable adapter');
    assert.equal(typeof ALL_TOOLS[name], 'function');
    assert.equal(typeof READ_ONLY_TOOLS[name], 'function');
    assert.equal(ACTION_TOOLS.has(name), false);
  });
}
