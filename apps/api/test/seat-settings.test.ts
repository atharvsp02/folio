/**
 * The seat settings and the startup guard (apps/api/src/lib/seat-settings.ts,
 * called from apps/api/src/lib/env.ts; registered as hosted-only in
 * lib/hosted-settings.ts). A self-hosted install must not carry them, and a
 * hosted cell must not start without all four. No database.
 *
 * Run: pnpm --filter @folio/api test test/seat-settings.test.ts
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { HOSTED_ONLY_SETTINGS } from '../src/lib/hosted-settings.js';
import { parseSeatSettings, parseSeatsPurchaseUrl, SEAT_SETTING_NAMES, SEATS_PURCHASE_URL_SETTING, validateSeatEnvironment } from '../src/lib/seat-settings.js';

const SEATS = {
  FOLIO_CELL_ID: 'cell-7f3a9c',
  FOLIO_SEAT_PUBLIC_KEYS: 'A6EHv_POEL4dcN0Y50vAmWfk1jCbpQ1fHdyGZBJVMbg',
  FOLIO_SEAT_STATEMENT_URL: 'https://control.test.invalid/v1/seat-statement',
  FOLIO_SEAT_FETCH_TOKEN: 'zz-secret-fetch-token-zz',
};
type Case = [label: string, change: Record<string, string>, named: RegExp];
const BROKEN: Case[] = [
  ['cell ID missing', { FOLIO_CELL_ID: '' }, /FOLIO_CELL_ID/],
  ['cell ID with a space', { FOLIO_CELL_ID: 'cell 7f' }, /FOLIO_CELL_ID/],
  ['no public key', { FOLIO_SEAT_PUBLIC_KEYS: '' }, /FOLIO_SEAT_PUBLIC_KEYS/],
  ['a public key that is not 32 bytes', { FOLIO_SEAT_PUBLIC_KEYS: 'zz-not-a-key-zz' }, /FOLIO_SEAT_PUBLIC_KEYS/],
  ['plain http address', { FOLIO_SEAT_STATEMENT_URL: 'http://control.test.invalid/v1/seat-statement' }, /FOLIO_SEAT_STATEMENT_URL/],
  ['address with a password', { FOLIO_SEAT_STATEMENT_URL: 'https://u:zz-pw-zz@control.test.invalid/' }, /FOLIO_SEAT_STATEMENT_URL/],
  ['no fetch token', { FOLIO_SEAT_FETCH_TOKEN: ' ' }, /FOLIO_SEAT_FETCH_TOKEN/],
];
const SECRETS = ['zz-secret-fetch-token-zz', 'zz-not-a-key-zz', 'zz-pw-zz'];
const SEATS_PAGE = 'https://control.test.invalid/seats';

test('all four seat settings are hosted-only', () => {
  for (const name of SEAT_SETTING_NAMES) assert.ok(HOSTED_ONLY_SETTINGS.includes(name), name);
  assert.deepEqual([...SEAT_SETTING_NAMES].sort(), Object.keys(SEATS).sort());
});

test('parse: usable settings, and each way they are not', () => {
  const parsed = parseSeatSettings(SEATS);
  assert.ok(parsed.ok);
  assert.equal(parsed.settings.cellId, 'cell-7f3a9c');
  assert.equal(parseSeatSettings({}).ok, false);
  for (const [label, change, named] of BROKEN) {
    const result = parseSeatSettings({ ...SEATS, ...change });
    assert.equal(result.ok, false, label);
    if (!result.ok) assert.match(result.problems.join('\n'), named, label);
  }
  // Self-hosted: nothing is checked.
  assert.doesNotThrow(() => validateSeatEnvironment(false, {}));
  assert.throws(() => validateSeatEnvironment(true, {}),
    /FOLIO_CELL_ID.*FOLIO_SEAT_PUBLIC_KEYS.*FOLIO_SEAT_STATEMENT_URL.*FOLIO_SEAT_FETCH_TOKEN/);
  assert.doesNotThrow(() => validateSeatEnvironment(true, SEATS));
});

test('the "Buy more seats" page: optional, hosted-only, https without credentials', () => {
  assert.equal(SEATS_PURCHASE_URL_SETTING, 'FOLIO_HOSTED_SEATS_URL');
  assert.ok(HOSTED_ONLY_SETTINGS.includes(SEATS_PURCHASE_URL_SETTING));
  assert.deepEqual(parseSeatsPurchaseUrl({}), { ok: true, url: null });
  assert.deepEqual(parseSeatsPurchaseUrl({ FOLIO_HOSTED_SEATS_URL: ' ' }), { ok: true, url: null });
  assert.deepEqual(parseSeatsPurchaseUrl({ FOLIO_HOSTED_SEATS_URL: SEATS_PAGE }), { ok: true, url: SEATS_PAGE });
  for (const bad of ['http://control.test.invalid/seats', 'https://u:zz-pw-zz@control.test.invalid/seats', 'javascript:alert(1)', 'not a url']) {
    const parsed = parseSeatsPurchaseUrl({ FOLIO_HOSTED_SEATS_URL: bad });
    assert.equal(parsed.ok, false, bad);
    assert.throws(() => validateSeatEnvironment(true, { ...SEATS, FOLIO_HOSTED_SEATS_URL: bad }), (error: Error) => {
      assert.match(error.message, /FOLIO_HOSTED_SEATS_URL must be an https address/);
      assert.ok(!error.message.includes('zz-pw-zz'), 'no setting value printed');
      return true;
    }, bad);
  }
  assert.doesNotThrow(() => validateSeatEnvironment(true, { ...SEATS, FOLIO_HOSTED_SEATS_URL: SEATS_PAGE }));
});

const GUARDED = ['FOLIO_HOSTED', ...HOSTED_ONLY_SETTINGS];
function start(overrides: Record<string, string>) {
  const source = new URL('../src/lib/env.ts', import.meta.url).href;
  const script = `await import(${JSON.stringify(source)}); console.log('started');`;
  const inherited = Object.fromEntries(Object.entries(process.env).filter(([name]) => !GUARDED.includes(name)));
  return spawnSync(process.execPath, ['--import', import.meta.resolve('tsx'), '--input-type=module', '--eval', script], {
    encoding: 'utf8', timeout: 20_000, windowsHide: true,
    env: { ...inherited, NODE_ENV: 'test', DOTENV_CONFIG_QUIET: 'true',
      DATABASE_URL: 'postgres://fixture@127.0.0.1:1/never_connected',
      FOLIO_APP_RUNS_ENABLED: 'false', ...overrides },
  });
}

test('env import: a seat setting without hosted mode stops startup', () => {
  const cases: Array<[string, Record<string, string>]> = [
    ['all four, switch unset', SEATS],
    ['fetch token only, switch unset', { FOLIO_SEAT_FETCH_TOKEN: SEATS.FOLIO_SEAT_FETCH_TOKEN }],
    ['empty cell ID, switch unset', { FOLIO_CELL_ID: '' }],
    ['all four, FOLIO_HOSTED=false', { FOLIO_HOSTED: 'false', ...SEATS }],
    ['the seats page only, switch unset', { FOLIO_HOSTED_SEATS_URL: SEATS_PAGE }],
  ];
  for (const [label, overrides] of cases) {
    const child = start(overrides);
    assert.equal(child.status, 1, `${label}: env import must fail before startup`);
    assert.match(child.stderr, /hosted-only setting/, label);
    assert.equal(child.stdout, '', label);
    for (const value of SECRETS) assert.ok(!child.stderr.includes(value), `${label}: no setting value printed`);
  }
});

test('env import: hosted mode without usable seat settings stops startup', () => {
  const cases: Case[] = [
    ['no seat settings', {}, /FOLIO_CELL_ID/],
    ...BROKEN.map(([label, change, named]): Case => [label, { ...SEATS, ...change }, named]),
  ];
  for (const [label, seats, named] of cases) {
    const child = start({ FOLIO_HOSTED: 'true', ...seats });
    assert.equal(child.status, 1, `${label}: env import must fail before startup`);
    assert.match(child.stderr, /Hosted mode needs a usable seat statement setup/, label);
    assert.match(child.stderr, named, label);
    assert.equal(child.stdout, '', label);
    for (const value of SECRETS) assert.ok(!child.stderr.includes(value), `${label}: no setting value printed`);
  }
});

test('env import: hosted mode with all four seat settings starts, with or without the seats page', () => {
  for (const extra of [{}, { FOLIO_HOSTED_SEATS_URL: SEATS_PAGE }]) {
    const child = start({ FOLIO_HOSTED: 'true', ...SEATS, ...extra });
    assert.equal(child.status, 0, child.stderr);
    assert.equal(child.stdout.trim(), 'started');
  }
});
