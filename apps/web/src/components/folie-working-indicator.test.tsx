import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { FolieWorkingIndicator, folieWorkingReducer, visibleFolieWork, type FolieWorkingEvent } from './folie-working-indicator';

const started: FolieWorkingEvent = {
  space_id: 'space-a', thread_id: null, agent_user_id: 'folie', agent_name: 'Folie',
  state: 'started', label: 'Reading the conversation…',
};
const begin = (event = started, now = 1_000) => folieWorkingReducer([], { type: 'working', event, now });

test('start records scope and expires after 120 seconds; another start refreshes it', () => {
  const state = begin();
  assert.equal(state.length, 1);
  assert.equal(state[0]?.expiresAt, 121_000);
  const refreshed = folieWorkingReducer(state, { type: 'working', event: started, now: 2_000 });
  assert.equal(refreshed.length, 1);
  assert.equal(refreshed[0]?.expiresAt, 122_000);
});

test('finish clears only the matching space, thread and agent', () => {
  const state = folieWorkingReducer(begin(), { type: 'working', event: { ...started, thread_id: 'root' }, now: 1_000 });
  const remaining = folieWorkingReducer(state, { type: 'working', event: { ...started, state: 'finished' }, now: 2_000 });
  assert.deepEqual(remaining.map(item => item.thread_id), ['root']);
  assert.deepEqual(folieWorkingReducer(remaining, { type: 'working', event: { ...started, thread_id: 'root', space_id: 'other', state: 'finished' }, now: 2_000 }), remaining);
  assert.deepEqual(folieWorkingReducer(remaining, { type: 'working', event: { ...started, thread_id: 'root', agent_user_id: 'other', state: 'finished' }, now: 2_000 }), remaining);
});

test('a Folie message clears its space/thread while human and unrelated messages do not', () => {
  const state = begin({ ...started, thread_id: 'root' });
  for (const message of [
    { space_id: 'space-a', parent_id: 'root', user_id: 'human' },
    { space_id: 'space-b', parent_id: 'root', user_id: 'folie' },
    { space_id: 'space-a', parent_id: 'other', user_id: 'folie' },
    { space_id: 'space-a', parent_id: null, user_id: 'folie' },
  ]) assert.deepEqual(folieWorkingReducer(state, { type: 'message', message }), state);
  assert.deepEqual(folieWorkingReducer(state, { type: 'message', message: { space_id: 'space-a', parent_id: 'root', user_id: 'folie' } }), []);
  assert.deepEqual(folieWorkingReducer(begin(), { type: 'message', message: { space_id: 'space-a', user_id: 'folie' } }), []);
});

test('timeout clears expired work at the boundary without clearing newer work', () => {
  const state = folieWorkingReducer(begin(), { type: 'working', event: { ...started, thread_id: 'root' }, now: 2_000 });
  assert.equal(folieWorkingReducer(state, { type: 'expire', now: 120_999 }).length, 2);
  assert.deepEqual(folieWorkingReducer(state, { type: 'expire', now: 121_000 }).map(item => item.thread_id), ['root']);
  assert.deepEqual(folieWorkingReducer(state, { type: 'expire', now: 122_000 }), []);
});

test('a dropped socket clears every in-flight row', () => {
  const state = folieWorkingReducer(begin(), { type: 'working', event: { ...started, thread_id: 'root' }, now: 2_000 });
  assert.deepEqual(folieWorkingReducer(state, { type: 'clear' }), []);
  const empty: readonly [] = [];
  assert.equal(folieWorkingReducer(empty, { type: 'clear' }), empty, 'clearing an empty store must not churn subscribers');
});

test('channel includes top-level work and inline thread roots; panel matches exactly', () => {
  let state = begin();
  for (const thread_id of ['root', 'hidden']) state = folieWorkingReducer(state, { type: 'working', event: { ...started, thread_id }, now: 1_000 });
  state = folieWorkingReducer(state, { type: 'working', event: { ...started, space_id: 'space-b' }, now: 1_000 });
  assert.deepEqual(visibleFolieWork(state, 'space-a', null, ['root']).map(item => item.thread_id), [null, 'root']);
  assert.deepEqual(visibleFolieWork(state, 'space-a', 'root').map(item => item.thread_id), ['root']);
  assert.deepEqual(visibleFolieWork(state, 'space-a', 'missing'), []);
});

test('indicator uses typing styling with accessible status and animated dot', () => {
  const html = renderToStaticMarkup(<FolieWorkingIndicator />);
  assert.match(html, />Folie<\/span> is reading the conversation…</);
  assert.match(html, /role="status"/);
  assert.match(html, /animate-pulse/);
  assert.match(html, /text-\[12px\]/);
});
