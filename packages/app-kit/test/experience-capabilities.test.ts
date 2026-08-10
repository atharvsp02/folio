import assert from 'node:assert/strict';
import test from 'node:test';
import { FolioExperienceResourceDocumentNodeSchema, FolioExperienceRichtextFieldProfileSchema,
  FolioExperienceFileFieldProfileSchema, FolioExperienceFileReferenceSchema,
  FolioExperienceResourceRefreshRequestSchema, FolioExperienceResourceFreshnessSchema,
  negotiateFolioExperienceCapabilities } from '../src/experience-capabilities.js';
import { createFolioResourceDocumentNode } from '../src/experience-sdk.js';

const record = '11111111-1111-4111-8111-111111111111';
const reference = { id: 'body', resource_key: 'messages', record_id: record };
test('resource documents carry existing opaque IDs and require negotiated profiles', () => {
  const node = createFolioResourceDocumentNode(reference, ['resource_document.v1']);
  assert.deepEqual(FolioExperienceResourceDocumentNodeSchema.parse(node), { kind: 'resource_document',
    profile_version: 'folio.resource_document.v1', ...reference });
  assert.throws(() => createFolioResourceDocumentNode(reference, []), /CAPABILITY_UNAVAILABLE/);
  for (const record_id of ['provider-id', 'https://mail.test/message', 'bearer-token']) {
    assert.throws(() => createFolioResourceDocumentNode({ ...reference, record_id }, ['resource_document.v1']));
    assert.equal(FolioExperienceResourceDocumentNodeSchema.safeParse({ ...node, record_id }).success, false);
  }
  for (const extra of [{ url: 'https://mail.test' }, { token: 'secret' }, { content: '<p>body</p>' }, { images: [] }]) {
    assert.equal(FolioExperienceResourceDocumentNodeSchema.safeParse({ ...node, ...extra }).success, false);
    assert.throws(() => createFolioResourceDocumentNode({ ...reference, ...extra }, ['resource_document.v1']));
  }
  assert.equal(FolioExperienceResourceDocumentNodeSchema.safeParse({ ...node, print_control_id: 'print' }).success, false);
});

test('negotiation distinguishes declared requirements from host implementation', () => {
  const host = { schema_version: 'folio.experience_capabilities.v1', view_version: 'folio.experience_view.v2', capabilities: ['resource_document.v1'] };
  const request = { schema_version: host.schema_version, view_version: host.view_version,
    required: ['resource_document.v1'], optional: ['resource_refresh.v1', 'richtext_field.v1'] };
  assert.deepEqual(negotiateFolioExperienceCapabilities(request, host), host);
  assert.throws(() => negotiateFolioExperienceCapabilities({ ...request, required: ['resource_refresh.v1'], optional: [] }, host), /CAPABILITY_UNAVAILABLE/);
  assert.throws(() => negotiateFolioExperienceCapabilities({ ...request, view_version: 'folio.experience_view.v99' }, host));
  assert.throws(() => negotiateFolioExperienceCapabilities({ ...request, optional: ['resource_document.v1'] }, host));
});

test('richtext and file declarations enforce reviewed bounds and reject authority flags', () => {
  const text = { profile_version: 'folio.richtext_field.v1', format: 'safe_compose_html',
    max_characters: 256 * 1024, max_bytes: 480 * 1024, links: 'host_validated', inline_images: 'host_files' };
  assert.equal(FolioExperienceRichtextFieldProfileSchema.safeParse(text).success, true);
  for (const extra of [{ max_characters: text.max_characters + 1 }, { max_bytes: text.max_bytes + 1 }, { nativeLinks: true }, { max_characters: 0 }]) {
    assert.equal(FolioExperienceRichtextFieldProfileSchema.safeParse({ ...text, ...extra }).success, false);
  }
  const files = { profile_version: 'folio.file_field.v1', max_files: 32, max_file_bytes: 25 * 1024 * 1024,
    max_total_bytes: 25 * 1024 * 1024, purpose: 'attachment' };
  assert.equal(FolioExperienceFileFieldProfileSchema.safeParse(files).success, true);
  for (const extra of [{ max_files: 33 }, { max_total_bytes: files.max_total_bytes + 1 }, { max_total_bytes: 100 }, { upload_url: 'https://test' }]) {
    assert.equal(FolioExperienceFileFieldProfileSchema.safeParse({ ...files, ...extra }).success, false);
  }
  assert.equal(FolioExperienceFileReferenceSchema.safeParse({ file_id: record }).success, true);
  assert.equal(FolioExperienceFileReferenceSchema.safeParse({ file_id: record, url: 'https://test' }).success, false);
});

test('refresh and freshness are closed contracts and cannot report unknown observations as current', () => {
  assert.equal(FolioExperienceResourceRefreshRequestSchema.safeParse({ schema_version: 'folio.experience_resource_refresh.v1', operation: 'refresh', record_id: record }).success, true);
  assert.equal(FolioExperienceResourceRefreshRequestSchema.safeParse({ schema_version: 'folio.experience_resource_refresh.v1', operation: 'read_one' }).success, false);
  const freshness = { schema_version: 'folio.experience_resource_freshness.v1', status: 'unknown', observed_at: null, revision: null };
  assert.equal(FolioExperienceResourceFreshnessSchema.safeParse(freshness).success, true);
  assert.equal(FolioExperienceResourceFreshnessSchema.safeParse({ ...freshness, status: 'current' }).success, false);
  assert.equal(FolioExperienceResourceFreshnessSchema.safeParse({ ...freshness, status: 'current', observed_at: '2026-10-09T00:00:00Z' }).success, true);
});
