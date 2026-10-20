import test from 'node:test';
import assert from 'node:assert/strict';
import { runFolieStarterCta } from './starter-cards';

test('E12: the Folie starter card is dismissed only after the DM opened', async () => {
  let dismissed = 0;
  assert.equal(await runFolieStarterCta(async () => true, () => { dismissed++; }), true);
  assert.equal(dismissed, 1);
});

test('E12: the Folie starter card stays when the DM did not open or the open failed', async () => {
  let dismissed = 0;
  assert.equal(await runFolieStarterCta(async () => false, () => { dismissed++; }), false);
  assert.equal(await runFolieStarterCta(async () => { throw new Error('offline'); }, () => { dismissed++; }), false);
  assert.equal(dismissed, 0);
});
