/**
 * Integration tests for starter workspace seeding, JSON export sanitization,
 * and admin-only route enforcement.
 *
 * Run against local Postgres:
 *   pnpm --filter @folio/api exec tsx --test test/production-features-db.test.ts
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test, { after, before } from 'node:test';
import { Hono } from 'hono';
import pg from 'pg';
import { safeTestDatabaseUrl } from './fixtures/safe-test-database.js';
import { seedStarterWorkspaceForOrg } from '../src/lib/starter-workspace.js';
import { buildWorkspaceJsonExport } from '../src/lib/workspace-export-json.js';
import { orgRoutes } from '../src/routes/org.js';

const databaseUrl = safeTestDatabaseUrl();
const skip = !databaseUrl;
let client: pg.Client;

const createdOrgIds: string[] = [];
const createdUserIds: string[] = [];

before(async () => {
  if (skip) return;
  client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
});

after(async () => {
  if (skip) return;
  for (const orgId of createdOrgIds) {
    await client.query('DELETE FROM task_labels WHERE task_id IN (SELECT id FROM tasks WHERE org_id = $1)', [orgId]);
    await client.query('DELETE FROM tasks WHERE org_id = $1', [orgId]);
    await client.query('DELETE FROM labels WHERE org_id = $1', [orgId]);
    await client.query('DELETE FROM project_spaces WHERE project_id IN (SELECT id FROM projects WHERE org_id = $1)', [orgId]);
    await client.query('DELETE FROM projects WHERE org_id = $1', [orgId]);
    await client.query('DELETE FROM wiki_pages WHERE org_id = $1', [orgId]);
    await client.query('DELETE FROM notes WHERE org_id = $1', [orgId]);
    await client.query('DELETE FROM messages WHERE org_id = $1', [orgId]);
    await client.query('DELETE FROM space_members WHERE space_id IN (SELECT id FROM spaces WHERE org_id = $1)', [orgId]);
    await client.query('DELETE FROM spaces WHERE org_id = $1', [orgId]);
    await client.query('DELETE FROM org_members WHERE org_id = $1', [orgId]);
    await client.query('DELETE FROM orgs WHERE id = $1', [orgId]);
  }
  for (const userId of createdUserIds) {
    await client.query('DELETE FROM onboarding_state WHERE user_id = $1', [userId]);
    await client.query('DELETE FROM users WHERE id = $1', [userId]);
  }
  await client.end();
});

test('starter workspace seeding populates empty org idempotently and export omits secrets & other orgs', { skip }, async () => {
  const ownerId = randomUUID();
  const memberId = randomUUID();
  const orgId = randomUUID();
  const otherOrgId = randomUUID();
  const otherUserId = randomUUID();

  createdUserIds.push(ownerId, memberId, otherUserId);
  createdOrgIds.push(orgId, otherOrgId);

  const secretHash = '$2a$10$DO_NOT_LEAK_THIS_HASH';
  await client.query(
    `INSERT INTO users (id, name, email, password_hash, email_verified) VALUES ($1, $2, $3, $4, true), ($5, $6, $7, $4, true), ($8, $9, $10, $4, true)`,
    [
      ownerId,
      'Workspace Owner',
      `owner-${ownerId.slice(0, 8)}@example.test`,
      secretHash,
      memberId,
      'Workspace Member',
      `member-${memberId.slice(0, 8)}@example.test`,
      otherUserId,
      'Other Owner',
      `other-${otherUserId.slice(0, 8)}@example.test`,
    ],
  );

  await client.query(
    `INSERT INTO orgs (id, name, slug, ai_config) VALUES ($1, $2, $3, $4::jsonb), ($5, $6, $7, $8::jsonb)`,
    [
      orgId,
      'Acme Test',
      `acme-test-${orgId.slice(0, 8)}`,
      JSON.stringify({ api_keys: { gemini: 'encrypted-secret-key-should-never-export' } }),
      otherOrgId,
      'Other Org',
      `other-org-${otherOrgId.slice(0, 8)}`,
      JSON.stringify({}),
    ],
  );

  await client.query(
    `INSERT INTO org_members (id, org_id, user_id, role) VALUES ($1, $2, $3, 'owner'), ($4, $2, $5, 'member'), ($6, $7, $8, 'owner')`,
    [randomUUID(), orgId, ownerId, randomUUID(), memberId, randomUUID(), otherOrgId, otherUserId],
  );
  await client.query(`INSERT INTO onboarding_state (id, user_id, org_created) VALUES ($1, $2, true)`, [randomUUID(), ownerId]);

  const firstSeed = await seedStarterWorkspaceForOrg(orgId, ownerId);
  assert.equal(firstSeed.seeded, true);
  if (firstSeed.seeded) {
    assert.equal(firstSeed.taskCount, 5);
    assert.equal(firstSeed.wikiPageCount, 3);
    assert.equal(firstSeed.noteCount, 1);
  }

  // Second attempt must refuse cleanly without duplicating records.
  const secondSeed = await seedStarterWorkspaceForOrg(orgId, ownerId);
  assert.deepEqual(secondSeed, { seeded: false, alreadyHasData: true });

  // Seed other org independently and add a soft-deleted & private assistant row in orgId.
  await seedStarterWorkspaceForOrg(otherOrgId, otherUserId);
  const spaceRow = await client.query(`SELECT id FROM spaces WHERE org_id = $1 LIMIT 1`, [orgId]);
  const spaceId = spaceRow.rows[0].id as string;
  await client.query(
    `INSERT INTO messages (id, org_id, space_id, user_id, content, is_deleted) VALUES ($1, $2, $3, $4, $5, true)`,
    [randomUUID(), orgId, spaceId, ownerId, 'DELETED_MESSAGE_SHOULD_NOT_EXPORT'],
  );
  await client.query(
    `INSERT INTO messages (id, org_id, space_id, user_id, content, metadata) VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
    [randomUUID(), orgId, spaceId, ownerId, 'TOOL_RESULT_SHOULD_NOT_EXPORT', JSON.stringify({ kind: 'tool_result' })],
  );
  await client.query(
    `INSERT INTO messages (id, org_id, space_id, user_id, content, metadata) VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
    [randomUUID(), orgId, spaceId, ownerId, 'HIDDEN_MESSAGE_SHOULD_NOT_EXPORT', JSON.stringify({ hidden: 'true' })],
  );

  const archive = await buildWorkspaceJsonExport(orgId);
  assert.ok(archive);
  assert.equal(archive.workspace.id, orgId);
  assert.equal(archive.projects.length, 1);
  assert.equal(archive.tasks.length, 5);
  assert.equal(archive.wiki_pages.length, 3);
  assert.equal(archive.notes.length, 1);

  const serialized = JSON.stringify(archive);
  assert.doesNotMatch(serialized, /DO_NOT_LEAK_THIS_HASH/);
  assert.doesNotMatch(serialized, /encrypted-secret-key-should-never-export/);
  assert.doesNotMatch(serialized, /DELETED_MESSAGE_SHOULD_NOT_EXPORT/);
  assert.doesNotMatch(serialized, /TOOL_RESULT_SHOULD_NOT_EXPORT/);
  assert.doesNotMatch(serialized, /HIDDEN_MESSAGE_SHOULD_NOT_EXPORT/);
  assert.doesNotMatch(serialized, new RegExp(otherOrgId));

  // Verify HTTP routes enforce admin permissions strictly.
  let currentUser = { id: memberId, org_id: orgId };
  const testApp = new Hono();
  testApp.use('*', async (c, next) => {
    (c as any).set('user', currentUser);
    await next();
  });
  testApp.route('/api/org', orgRoutes);

  const forbiddenSeed = await testApp.request('/api/org/starter-workspace', { method: 'POST' });
  assert.equal(forbiddenSeed.status, 403);

  const forbiddenExport = await testApp.request('/api/org/export');
  assert.equal(forbiddenExport.status, 403);

  currentUser = { id: ownerId, org_id: orgId };
  const conflictSeed = await testApp.request('/api/org/starter-workspace', { method: 'POST' });
  assert.equal(conflictSeed.status, 409);

  const okExport = await testApp.request('/api/org/export');
  assert.equal(okExport.status, 200);
  assert.match(okExport.headers.get('content-disposition') ?? '', /attachment; filename="folio-workspace-/);
  const downloaded = await okExport.json() as { workspace: { id: string }; tasks: unknown[] };
  assert.equal(downloaded.workspace.id, orgId);
  assert.equal(downloaded.tasks.length, 5);
});
