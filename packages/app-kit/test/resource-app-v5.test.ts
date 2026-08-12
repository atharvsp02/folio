import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildFolioAppPackage, buildFolioAppRequestedAuthorityReport, canonicalFolioAppRequestedAuthorityReportJson,
  diffFolioAppRequestedAuthority,
  FOLIO_EXPERIENCE_BRIDGE_VERSION, FOLIO_EXPERIENCE_RENDERER_VERSION,
  isFolioAppProtocolOperationSupported, parseFolioAppManifest, parseResourceAppManifest,
  parseRuntimeAppManifest, prepareFolioExperienceArtifact, verifyFolioAppPackageJson,
} from '../dist/index.js';

const recordSchema = { type: 'object' as const, properties: { subject: { type: 'string' as const, maxLength: 200 } },
  required: ['subject'], additionalProperties: false as const };
const actionSchema = { type: 'object' as const, properties: { message_id: { type: 'string' as const, maxLength: 120 } },
  required: ['message_id'], additionalProperties: false as const };
const base = {
  schema_version: '5' as const, id: 'community.example.email-lite', version: '1.0.0',
  name: 'Email Lite', license: 'MIT', compatibility: { app_protocol: '5' as const },
  modules: [], navigation: [],
  runtime_requirements: [{ key: 'mail_sync', protocol_version: 'folio.app_runtime_channel.v2' as const }],
  private_capabilities: [], runtime_actions: [],
  sync_descriptors: [{ schema_version: 'folio.app_sync_descriptor.v1' as const, key: 'mail',
    runtime_requirement_key: 'mail_sync', resource_type: 'email_message', requested_visibility: 'user_private' as const,
    record_schema: recordSchema, label_field: 'subject' }],
  experiences: [], public_actions: [],
};
const bundle = { schema_version: 'folio.experience_bundle.v1',
  worker_source: 'self.onmessage = () => postMessage({kind:"view"});', entry_view: 'inbox',
  resource_keys: ['mail'], action_keys: [] };

async function withExperience(manifest: typeof base = base, resourceKeys: string[] = ['mail']) {
  const artifact = await prepareFolioExperienceArtifact('experiences/inbox.json', { ...bundle, resource_keys: resourceKeys });
  const reference = { key: 'inbox', label: 'Inbox', artifact_path: artifact.path, artifact_digest: artifact.digest,
    bridge_version: FOLIO_EXPERIENCE_BRIDGE_VERSION, renderer_version: FOLIO_EXPERIENCE_RENDERER_VERSION };
  return { manifest: { ...manifest, experiences: [reference] }, artifact };
}

test('v5 sync-only App and Experience package are deterministic and only reviewable by the host', async () => {
  const { manifest, artifact } = await withExperience();
  const built = await buildFolioAppPackage({ manifest, artifacts: [artifact] });
  assert.equal(built.package.package_format, 'folio.app.package.v5');
  assert.deepEqual(await verifyFolioAppPackageJson(built.json), built);
  assert.equal((await buildFolioAppPackage({ manifest, artifacts: [artifact] })).json, built.json);
  assert.equal(parseResourceAppManifest(manifest).sync_descriptors[0]?.key, 'mail');
  assert.throws(() => parseRuntimeAppManifest(manifest));
  assert.equal(isFolioAppProtocolOperationSupported('5', 'authoring'), true);
  for (const operation of ['inspect', 'stage', 'review', 'activate'] as const) {
    assert.equal(isFolioAppProtocolOperationSupported('5', operation), true);
  }
  for (const operation of ['route', 'invoke'] as const) {
    assert.equal(isFolioAppProtocolOperationSupported('5', operation), false);
  }
  const report = buildFolioAppRequestedAuthorityReport(manifest);
  assert.equal(report.schema, 'folio.app.requested_authority.v5');
  assert.equal(report.requested_authority.classification.provider_access, false);
  assert.equal(report.requested_authority.classification.executable, false);
  assert.equal((report.requested_authority.requirements as { sync_descriptors: unknown[] }).sync_descriptors.length, 1);
  assert.equal(canonicalFolioAppRequestedAuthorityReportJson(manifest), canonicalFolioAppRequestedAuthorityReportJson(manifest));
  assert.deepEqual((await diffFolioAppRequestedAuthority({ proposed: manifest })).changed_atoms,
    ['connectors', 'experiences', 'sync_descriptors']);
  const widened = { ...manifest, sync_descriptors: [{ ...manifest.sync_descriptors[0]!, resource_type: 'email_thread' }] };
  assert.deepEqual((await diffFolioAppRequestedAuthority({ prior: manifest, proposed: widened })).changed_atoms,
    ['sync_descriptors']);
});

test('v5 mixed Runtime actions reference only v1; sync descriptors reference only v2', async () => {
  const mixed = { ...base,
    runtime_requirements: [...base.runtime_requirements, { key: 'mail_write', protocol_version: 'folio.app_runtime_channel.v1' as const }],
    private_capabilities: [{ key: 'archive', version: '1' as const, input_schema: actionSchema, output_schema: actionSchema }],
    runtime_actions: [{ key: 'archive_mail', label: 'Archive mail', capability_key: 'archive', runtime_requirement_key: 'mail_write' }],
  };
  assert.equal(parseFolioAppManifest(mixed).schema_version, '5');
  assert.equal((await buildFolioAppPackage({ manifest: mixed, artifacts: [] })).package.package_format, 'folio.app.package.v5');
  assert.throws(() => parseFolioAppManifest({ ...mixed, runtime_actions: [{ ...mixed.runtime_actions[0], runtime_requirement_key: 'mail_sync' }] }));
  assert.throws(() => parseFolioAppManifest({ ...mixed, sync_descriptors: [{ ...mixed.sync_descriptors[0], runtime_requirement_key: 'mail_write' }] }));
  assert.throws(() => parseFolioAppManifest({ ...mixed, runtime_actions: [{ ...mixed.runtime_actions[0], key: 'mail' }] }));
});

test('v5 rejects undeclared/oversized Experience resources and tampered package bytes', async () => {
  const { manifest, artifact } = await withExperience();
  await assert.rejects(() => buildFolioAppPackage({ manifest: { ...manifest, sync_descriptors: [] }, artifacts: [artifact] }));
  await assert.rejects(() => buildFolioAppPackage({ manifest: { ...manifest,
    runtime_requirements: [...manifest.runtime_requirements, ...manifest.runtime_requirements] }, artifacts: [artifact] }));
  await assert.rejects(() => buildFolioAppPackage({ manifest, artifacts: [] }), /exactly the artifacts/);
  const undeclared = await withExperience(base, ['other']);
  await assert.rejects(() => buildFolioAppPackage({ manifest: undeclared.manifest, artifacts: [undeclared.artifact] }), /declared sync resource/);
  const built = await buildFolioAppPackage({ manifest, artifacts: [artifact] });
  const changedManifest = JSON.parse(built.json); changedManifest.manifest.name = 'Changed';
  await assert.rejects(() => verifyFolioAppPackageJson(JSON.stringify(changedManifest)), /digest mismatch/);
  const changedArtifact = JSON.parse(built.json); changedArtifact.artifacts[0].content += ' ';
  await assert.rejects(() => verifyFolioAppPackageJson(JSON.stringify(changedArtifact)), /byte length mismatch/);
  assert.throws(() => parseFolioAppManifest({ ...base, provider_url: 'https://provider.example' }));
  assert.throws(() => parseFolioAppManifest({ ...base, sync_descriptors: [{ ...base.sync_descriptors[0], source_url: 'https://provider.example' }] }));
  for (const older of ['3', '4']) {
    assert.throws(() => parseFolioAppManifest({ ...base, schema_version: older,
      compatibility: { app_protocol: older } }));
  }
});
