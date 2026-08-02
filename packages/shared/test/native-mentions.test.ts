import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  extractNativeMentions, nativeMentionRef, nativeMentionToken, nativeMentionTokensToHtml,
  NativeMentionRefSchema, NativeMentionSourceSchema, stripNativeMentionAtoms,
} from '../src/native-mentions.js';

test('source scope is limited to chat, tasks and knowledge while notes and calendar are excluded', () => {
  for (const kind of ['message', 'task', 'task_comment', 'wiki_page']) {
    assert(NativeMentionSourceSchema.safeParse({ kind, id: 'source-1' }).success);
  }
  for (const kind of ['note', 'calendar', 'calendar_event', 'canvas']) {
    assert.equal(NativeMentionSourceSchema.safeParse({ kind, id: 'source-1' }).success, false);
  }
});

test('HTML and Markdown share lossless native identities and deduplicate occurrences', () => {
  const task = nativeMentionRef('task', 'task-42');
  const wiki = nativeMentionRef('wiki_page', 'wiki-1');
  const person = nativeMentionRef('person', 'user-1');
  const body = `<p><span data-folio-ref-id="user-1" data-folio-ref-kind="person">@Stale name</span> ${nativeMentionToken(task)} ${nativeMentionToken(wiki)} ${nativeMentionToken(task)}</p>`;
  assert.deepEqual(extractNativeMentions(body), [task, wiki, person]);
  assert.deepEqual(extractNativeMentions(nativeMentionTokensToHtml(nativeMentionToken(wiki))), [wiki]);
  assert.equal(task.schema_version, 'folio.resource_ref.v1');
  assert.equal(person.schema_version, 'folio.resource_ref.v2');
});

test('quoted/code content and forged attributes do not become mention authority', () => {
  assert.deepEqual(extractNativeMentions([
    '<code>[[folio:person:quoted]]</code>',
    '<blockquote>[[folio:person:quoted2]]</blockquote>',
    '```\n[[folio:person:fenced]]\n```',
    '> [[folio:person:quote]]',
    '<span data-folio-ref-kind="person" data-folio-ref-id="a" data-folio-ref-id="b">',
    '[[folio:task:bad/id]]',
  ].join('\n')), []);
  assert.equal(NativeMentionRefSchema.safeParse({
    ...nativeMentionRef('task', 'one'), org_id: 'other',
  }).success, false);
});

test('bounded reference extraction rejects oversized recipient sets', () => {
  assert.throws(() => extractNativeMentions(
    Array.from({ length: 101 }, (_, i) => nativeMentionToken(nativeMentionRef('person', `p${i}`))).join(' '),
  ), /Too many native references/);
});
test('incomplete and nested literals, comments and attribute values cannot notify', () => {
  for (const body of [
    'Inline `[[folio:person:a]]`',
    'Inline `[[folio:person:a]]',
    '~~~js\n[[folio:person:a]]',
    '<blockquote><blockquote>[[folio:person:a]]</blockquote>[[folio:person:b]]</blockquote>',
    '<pre>[[folio:person:a]]',
    '<!-- [[folio:person:a]] -->',
    '<a title="[[folio:person:a]]">Hello</a>',
    '    [[folio:person:a]]',
    '\\[[folio:person:a]]',
    '[label [[folio:person:a]]](https://example.test)',
    '`across\n[[folio:person:a]]`',
  ]) assert.deepEqual(extractNativeMentions(body), []);
});

test('HTML rendering preserves literal reference examples and attribute values', () => {
  for (const body of [
    '<code>[[folio:person:a]]</code>', '<blockquote>[[folio:person:a]]</blockquote>',
    '```\n[[folio:person:a]]\n```', '> [[folio:person:a]]',
    '<a title="[[folio:person:a]]">Example</a>',
  ]) assert.equal(nativeMentionTokensToHtml(body), body);
});

test('model-prefixed native tokens render one mention while retaining identity and literal examples', () => {
  for (const kind of ['person', 'task', 'wiki_page'] as const) {
    const ref = nativeMentionRef(kind, 'live-target');
    const token = nativeMentionToken(ref);
    assert.equal(nativeMentionTokensToHtml('@' + token), nativeMentionTokensToHtml(token), 'the chip supplies its own @ label');
    assert.equal(nativeMentionTokensToHtml('\\@' + token), '\\@' + nativeMentionTokensToHtml(token), 'an escaped literal prefix retains its existing meaning');
    assert.deepEqual(extractNativeMentions('@' + token), [ref]);
    for (const literal of ['`@' + token + '`', '<code>@' + token + '</code>', '> @' + token]) {
      assert.equal(nativeMentionTokensToHtml(literal), literal);
      assert.deepEqual(extractNativeMentions(literal), []);
    }
  }
});

test('quoted HTML delimiters and incomplete links stay literal while canonical atoms survive', () => {
  const body = '<a title="> [[folio:person:hidden]]">Example</a> [[folio:task:visible]]';
  assert.deepEqual(extractNativeMentions(body), [nativeMentionRef('task', 'visible')]);
  assert(nativeMentionTokensToHtml(body).includes('title="> [[folio:person:hidden]]"'));
  assert.deepEqual(extractNativeMentions('[label [[folio:person:hidden]]](unfinished'), []);
  assert.equal(stripNativeMentionAtoms('<span data-folio-ref-kind="person"><strong>@Stale</strong></span> keep'), ' keep');
  assert.equal(stripNativeMentionAtoms('[[folio:person:bad @Stale]] keep'), ' keep');
});

test('large adversarial delimiter and malformed-atom inputs do not cause parser backtracking', () => {
  const inputs = [
    'Inline ' + String.fromCharCode(96).repeat(200_000),
    '<span ' + 'data-folio-ref-kind '.repeat(30_000) + '>unterminated',
    '[[folio:task:' + '[[folio:task:!'.repeat(30_000),
  ];
  const start = performance.now();
  for (const input of inputs) {
    assert.deepEqual(extractNativeMentions(input), []);
    assert.equal(nativeMentionTokensToHtml(input), input);
    stripNativeMentionAtoms(input);
  }
  assert(performance.now() - start < 10_000, 'Adversarial inputs must finish within the conservative CI budget');
});
