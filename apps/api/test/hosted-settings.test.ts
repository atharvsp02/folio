/**
 * Startup guard around the hosted-mode switch (apps/api/src/lib/hosted-settings.ts,
 * called from apps/api/src/lib/env.ts). A mistyped FOLIO_HOSTED, or a
 * hosted-only setting present with hosted mode off, must stop the API at
 * startup: otherwise a hosted cell would start as a self-hosted install and
 * its first visitor could claim it without a setup token. No database.
 *
 * Run: pnpm --filter @folio/api test test/hosted-settings.test.ts
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import {
  HOSTED_ONLY_SETTINGS,
  presentHostedOnlySettings,
  validateHostedModeEnvironment,
} from '../src/lib/hosted-settings.js';

const HASH = 'a'.repeat(64);
const EXPIRES_AT = '2026-12-04T10:00:00Z';
// A hosted cell does not start without its four seat settings (seat-settings.test.ts).
const SEATS = {
  FOLIO_CELL_ID: 'cell-7f3a9c',
  FOLIO_SEAT_PUBLIC_KEYS: 'A6EHv_POEL4dcN0Y50vAmWfk1jCbpQ1fHdyGZBJVMbg',
  FOLIO_SEAT_STATEMENT_URL: 'https://control.test.invalid/v1/seat-statement',
  FOLIO_SEAT_FETCH_TOKEN: 'test-fetch-token',
};
// What isHostedMode() answers for an environment; the guard is handed it.
const hosted = (source: NodeJS.ProcessEnv) => source.FOLIO_HOSTED === 'true';
const check = (source: NodeJS.ProcessEnv) => validateHostedModeEnvironment(hosted(source), source);

test('the switch may be unset, "true" or "false", and nothing else', () => {
  assert.doesNotThrow(() => check({}));
  assert.doesNotThrow(() => check({ FOLIO_HOSTED: 'false' }));
  assert.doesNotThrow(() => check({ FOLIO_HOSTED: 'true' }));
  for (const value of ['1', 'TRUE', 'True', 'true ', ' true', '', ' ', 'yes', 'on', '0', 'FALSE', 'false ', 'hosted']) {
    assert.throws(() => check({ FOLIO_HOSTED: value }), /FOLIO_HOSTED must be exactly "true" or "false"/, JSON.stringify(value));
    // The same typo beside a complete setup token is still a startup error.
    assert.throws(
      () => check({ FOLIO_HOSTED: value, FOLIO_SETUP_TOKEN_SHA256: HASH, FOLIO_SETUP_TOKEN_EXPIRES_AT: EXPIRES_AT }),
      /FOLIO_HOSTED must be exactly "true" or "false"/, JSON.stringify(value));
  }
});

test('a hosted-only setting needs hosted mode, whatever its value', () => {
  assert.deepEqual([...HOSTED_ONLY_SETTINGS], ['FOLIO_SETUP_TOKEN_SHA256', 'FOLIO_SETUP_TOKEN_EXPIRES_AT', ...Object.keys(SEATS), 'FOLIO_HOSTED_SEATS_URL',
    'FOLIO_HOSTED_LIMIT_OUTGOING_PER_MINUTE', 'FOLIO_HOSTED_LIMIT_OUTGOING_PER_HOUR', 'FOLIO_HOSTED_LIMIT_SCHEDULED_MESSAGES', 'FOLIO_HOSTED_LIMIT_REMINDERS', 'FOLIO_HOSTED_LIMIT_STORAGE_PERCENT', 'FOLIO_HOSTED_LIMIT_STORAGE_FREE_MB']);
  for (const off of [{}, { FOLIO_HOSTED: 'false' }]) {
    for (const name of HOSTED_ONLY_SETTINGS) {
      for (const value of [HASH, EXPIRES_AT, 'anything', '']) {
        assert.throws(() => check({ ...off, [name]: value }), (error: Error) => {
          assert.match(error.message, new RegExp(`${name} is a hosted-only setting, but FOLIO_HOSTED is not "true"`));
          if (value) assert.ok(!error.message.includes(value), 'the value of a hosted-only setting is not printed');
          return true;
        }, `${JSON.stringify(off)} ${name}=${JSON.stringify(value)}`);
      }
    }
    assert.throws(
      () => check({ ...off, FOLIO_SETUP_TOKEN_SHA256: HASH, FOLIO_SETUP_TOKEN_EXPIRES_AT: EXPIRES_AT }),
      /FOLIO_SETUP_TOKEN_SHA256 and FOLIO_SETUP_TOKEN_EXPIRES_AT are hosted-only settings/);
  }
  // In hosted mode they are allowed, and so is their absence.
  assert.doesNotThrow(() => check({ FOLIO_HOSTED: 'true', FOLIO_SETUP_TOKEN_SHA256: HASH, FOLIO_SETUP_TOKEN_EXPIRES_AT: EXPIRES_AT }));
  assert.doesNotThrow(() => check({ FOLIO_HOSTED: 'true' }));
  assert.deepEqual(presentHostedOnlySettings({ FOLIO_SETUP_TOKEN_EXPIRES_AT: '', OTHER: 'x' }), ['FOLIO_SETUP_TOKEN_EXPIRES_AT']);
  assert.deepEqual(presentHostedOnlySettings({ OTHER: 'x' }), []);
});

const GUARDED = ['FOLIO_TEST_FAILURE_SWITCHES', 'FOLIO_HOSTED', ...HOSTED_ONLY_SETTINGS];
function start(overrides: Record<string, string>) {
  const source = new URL('../src/lib/env.ts', import.meta.url).href;
  const script = `await import(${JSON.stringify(source)}); console.log('started');`;
  // Unset means unset here: an empty value is itself one of the refused cases.
  const inherited = Object.fromEntries(Object.entries(process.env).filter(([name]) => !GUARDED.includes(name)));
  return spawnSync(process.execPath, ['--import', import.meta.resolve('tsx'), '--input-type=module', '--eval', script], {
    encoding: 'utf8', timeout: 20_000, windowsHide: true,
    env: { ...inherited, NODE_ENV: 'test', DOTENV_CONFIG_QUIET: 'true',
      DATABASE_URL: 'postgres://fixture@127.0.0.1:1/never_connected',
      FOLIO_APP_RUNS_ENABLED: 'false', ...overrides },
  });
}

test('env import: a mistyped FOLIO_HOSTED stops startup, with or without a setup token beside it', () => {
  for (const value of ['1', 'TRUE', 'true ', '']) {
    for (const beside of [{}, { FOLIO_SETUP_TOKEN_SHA256: HASH, FOLIO_SETUP_TOKEN_EXPIRES_AT: EXPIRES_AT }]) {
      const label = `FOLIO_HOSTED=${JSON.stringify(value)} ${Object.keys(beside).length ? 'with' : 'without'} a setup token`;
      const child = start({ FOLIO_HOSTED: value, ...beside });
      assert.equal(child.status, 1, `${label}: env import must fail before startup`);
      assert.match(child.stderr, /FOLIO_HOSTED must be exactly "true" or "false"/, label);
      assert.equal(child.stdout, '', `${label}: no successful startup marker`);
      assert.ok(!child.stderr.includes(HASH), `${label}: the hash is not printed`);
    }
  }
});

test('env import: a setup-token setting without hosted mode stops startup', () => {
  for (const [label, overrides] of [
    ['hash and expiry, switch unset', { FOLIO_SETUP_TOKEN_SHA256: HASH, FOLIO_SETUP_TOKEN_EXPIRES_AT: EXPIRES_AT }],
    ['hash only, switch unset', { FOLIO_SETUP_TOKEN_SHA256: HASH }],
    ['expiry only, switch unset', { FOLIO_SETUP_TOKEN_EXPIRES_AT: EXPIRES_AT }],
    ['empty hash, switch unset', { FOLIO_SETUP_TOKEN_SHA256: '' }],
    ['hash and expiry, FOLIO_HOSTED=false', { FOLIO_HOSTED: 'false', FOLIO_SETUP_TOKEN_SHA256: HASH, FOLIO_SETUP_TOKEN_EXPIRES_AT: EXPIRES_AT }],
  ] as const) {
    const child = start(overrides);
    assert.equal(child.status, 1, `${label}: env import must fail before startup`);
    assert.match(child.stderr, /hosted-only setting/, label);
    assert.match(child.stderr, /FOLIO_HOSTED is not "true"/, label);
    assert.equal(child.stdout, '', `${label}: no successful startup marker`);
    assert.ok(!child.stderr.includes(HASH), `${label}: the hash is not printed`);
  }
});

test('env import: self-hosted (unset or "false") and hosted ("true") installs start', () => {
  for (const [label, overrides] of [
    ['switch unset', {}],
    ['FOLIO_HOSTED=false', { FOLIO_HOSTED: 'false' }],
    ['FOLIO_HOSTED=true', { FOLIO_HOSTED: 'true', ...SEATS }],
    ['FOLIO_HOSTED=true with a setup token', { FOLIO_HOSTED: 'true', FOLIO_SETUP_TOKEN_SHA256: HASH, FOLIO_SETUP_TOKEN_EXPIRES_AT: EXPIRES_AT, ...SEATS }],
  ] as const) {
    const child = start(overrides);
    assert.equal(child.status, 0, `${label}: ${child.stderr}`);
    assert.equal(child.stdout.trim(), 'started', label);
  }
});

test('env import: a test failure switch that does not name this install stops startup', () => {
  for (const [label, overrides] of [
    ['self-hosted, "true"', { FOLIO_TEST_FAILURE_SWITCHES: 'true' }],
    ['hosted, "on"', { FOLIO_HOSTED: 'true', ...SEATS, FOLIO_TEST_FAILURE_SWITCHES: 'on' }],
    ['hosted, another cell', { FOLIO_HOSTED: 'true', ...SEATS, FOLIO_TEST_FAILURE_SWITCHES: 'cell:cell-other' }],
  ] as const) {
    const child = start(overrides);
    assert.equal(child.status, 1, `${label}: env import must fail before startup`);
    assert.match(child.stderr, /FOLIO_TEST_FAILURE_SWITCHES/, label);
    assert.equal(child.stdout, '', `${label}: no successful startup marker`);
  }
  const self = start({ FOLIO_TEST_FAILURE_SWITCHES: 'on' });
  assert.equal(self.status, 0, self.stderr);
  const cell = start({ FOLIO_HOSTED: 'true', ...SEATS, FOLIO_TEST_FAILURE_SWITCHES: `cell:${SEATS.FOLIO_CELL_ID}` });
  assert.equal(cell.status, 0, cell.stderr);
  assert.match(cell.stderr, /FOLIO_TEST_FAILURE_SWITCHES is on/);
});
