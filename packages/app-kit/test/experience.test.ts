import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  FOLIO_EXPERIENCE_BRIDGE_VERSION, FOLIO_EXPERIENCE_RENDERER_VERSION,
  FOLIO_EXPERIENCE_RENDERER_V2_VERSION, FolioExperienceReferenceSchema,
  prepareFolioExperienceArtifact, verifyFolioExperienceArtifact,
} from '../src/experience.js';
import { InstalledExperienceSchema } from '../src/installed-authoring.js';

const bundle = {
  schema_version: 'folio.experience_bundle.v1',
  worker_source: 'self.onmessage = () => postMessage({kind:"view"});',
  entry_view: 'workspace',
  resource_keys: ['records'],
  action_keys: ['create_label'],
} as const;
const path = 'experiences/workspace.json';

test('background refresh copy survives signed artifact preparation and verification', async () => {
  const description = 'Keep project updates current while this app is closed.';
  const artifact = await prepareFolioExperienceArtifact(path, {...bundle, background_refresh_description: description});
  const reference = {
    artifact_path: path, artifact_digest: artifact.digest,
    bridge_version: FOLIO_EXPERIENCE_BRIDGE_VERSION, renderer_version: FOLIO_EXPERIENCE_RENDERER_VERSION,
  };
  const verified = await verifyFolioExperienceArtifact(reference, artifact);
  assert.equal(verified.background_refresh_description, description);
  assert.equal(JSON.parse(artifact.content).background_refresh_description, description);
  for (const invalid of ['', ' ', 'x'.repeat(501), 42, null, 'bad\u0000text']) {
    await assert.rejects(() => prepareFolioExperienceArtifact(path, {...bundle, background_refresh_description: invalid}));
  }
});

test('signed renderer profiles require an explicit implemented capability at artifact and authoring boundaries', async () => {
  const artifact = await prepareFolioExperienceArtifact(path, bundle);
  const legacy = { artifact_path: path, artifact_digest: artifact.digest,
    bridge_version: FOLIO_EXPERIENCE_BRIDGE_VERSION, renderer_version: FOLIO_EXPERIENCE_RENDERER_VERSION };
  assert.equal(JSON.stringify(FolioExperienceReferenceSchema.parse(legacy)), JSON.stringify(legacy));
  assert.equal(Object.hasOwn(FolioExperienceReferenceSchema.parse(legacy), 'capabilities'), false);
  const v2 = { ...legacy, renderer_version: FOLIO_EXPERIENCE_RENDERER_V2_VERSION, capabilities: ['resource_document.v1'] };
  assert.deepEqual(await verifyFolioExperienceArtifact(v2, artifact), bundle);
  assert.deepEqual(InstalledExperienceSchema.parse({ ...v2, key: 'workspace', label: 'Workspace' }), { ...v2, key: 'workspace', label: 'Workspace' });
  for (const capabilities of [['richtext_field.v1'], ['file_field.v1'], ['resource_document.v1','richtext_field.v1','file_field.v1']]) {
    const selected={...v2,capabilities};assert.deepEqual(await verifyFolioExperienceArtifact(selected,artifact),bundle);
    assert.equal(InstalledExperienceSchema.safeParse({...selected,key:'workspace',label:'Workspace'}).success,true);
  }
  for (const profile of [
    { renderer_version: FOLIO_EXPERIENCE_RENDERER_VERSION, capabilities: ['resource_document.v1'] },
    { renderer_version: FOLIO_EXPERIENCE_RENDERER_V2_VERSION },
    { renderer_version: FOLIO_EXPERIENCE_RENDERER_V2_VERSION, capabilities: [] },
    { renderer_version: FOLIO_EXPERIENCE_RENDERER_V2_VERSION, capabilities: ['resource_document.v1', 'resource_document.v1'] },
    { renderer_version: FOLIO_EXPERIENCE_RENDERER_V2_VERSION, capabilities: ['resource_refresh.v1'] },
    { renderer_version: 'folio.trusted_renderer.v99', capabilities: ['resource_document.v1'] },
  ]) {
    // Remove optional capabilities from the valid base to exercise missing declarations too.
    const changed = { ...legacy, ...profile };
    assert.equal(FolioExperienceReferenceSchema.safeParse(changed).success, false);
    assert.equal(InstalledExperienceSchema.safeParse({ ...changed, key: 'workspace', label: 'Workspace' }).success, false);
    await assert.rejects(() => verifyFolioExperienceArtifact(changed, artifact));
  }
  assert.equal(artifact.content, JSON.stringify(bundle));
});

test('search requires explicit closed bundle v2 pinned by canonical artifact bytes', async () => {
  const old = await prepareFolioExperienceArtifact(path, bundle);
  assert.equal(old.content, JSON.stringify(bundle));
  await assert.rejects(() => prepareFolioExperienceArtifact(path, { ...bundle, search_resource_keys: ['records'] }));
  await assert.rejects(() => prepareFolioExperienceArtifact(path, { ...bundle, schema_version: 'folio.experience_bundle.v2', search_resource_keys: [] }));
  await assert.rejects(() => prepareFolioExperienceArtifact(path, { ...bundle, schema_version: 'folio.experience_bundle.v2', search_resource_keys: ['foreign'] }));
  const v2 = { ...bundle, schema_version: 'folio.experience_bundle.v2', search_resource_keys: ['records'] };
  const artifact = await prepareFolioExperienceArtifact(path, v2);
  assert.notEqual(artifact.digest, old.digest);
  const reference = { artifact_path: path, artifact_digest: artifact.digest,
    bridge_version: FOLIO_EXPERIENCE_BRIDGE_VERSION, renderer_version: FOLIO_EXPERIENCE_RENDERER_VERSION };
  assert.deepEqual(await verifyFolioExperienceArtifact(reference, artifact), v2);
  await assert.rejects(() => verifyFolioExperienceArtifact({ ...reference, artifact_digest: old.digest }, artifact));
  await assert.rejects(() => prepareFolioExperienceArtifact(path, { ...v2, schema_version: 'folio.experience_bundle.v3' }));
});

test('canonical Experience artifact verifies its exact path, MIME, length and digest', async () => {
  const artifact = await prepareFolioExperienceArtifact(path, bundle);
  const ref = { artifact_path: path, artifact_digest: artifact.digest,
    bridge_version: FOLIO_EXPERIENCE_BRIDGE_VERSION,
    renderer_version: FOLIO_EXPERIENCE_RENDERER_VERSION };
  assert.deepEqual(await verifyFolioExperienceArtifact(ref, artifact), bundle);
  await assert.rejects(() => verifyFolioExperienceArtifact(ref, {
    ...artifact, content: artifact.content.replace('workspace', 'wrong_view'),
  }), /mismatch/);
  await assert.rejects(() => verifyFolioExperienceArtifact(ref, {
    ...artifact, media_type: 'text/html',
  }));
  await assert.rejects(() => verifyFolioExperienceArtifact({
    ...ref, artifact_path: 'experiences/other.json',
  }, artifact), /reference mismatch/);
  await assert.rejects(() => verifyFolioExperienceArtifact({
    ...ref, artifact_digest: 'sha256:' + '0'.repeat(64),
  }, artifact), /reference mismatch/);
});

test('Experience bundle rejects unknown fields, traversal, unsorted keys and oversized source', async () => {
  await assert.rejects(() => prepareFolioExperienceArtifact('experiences/../escape.json', bundle));
  await assert.rejects(() => prepareFolioExperienceArtifact(path, { ...bundle, install_script: 'npm run postinstall' }));
  await assert.rejects(() => prepareFolioExperienceArtifact(path, {
    ...bundle, action_keys: ['z_action', 'a_action'],
  }));
  await assert.rejects(() => prepareFolioExperienceArtifact(path, {
    ...bundle, worker_source: 'x'.repeat(112 * 1024 + 1),
  }));
});

test('Experience bundle admits a Worker source up to exactly 112 KiB', async () => {
  for (const size of [96 * 1024 + 1, 112 * 1024]) {
    const artifact = await prepareFolioExperienceArtifact(path, { ...bundle, worker_source: 'x'.repeat(size) });
    assert.equal(JSON.parse(artifact.content).worker_source.length, size);
  }
});


test('state requires bundle v3 and preserves canonical v1/v2 bytes', async () => {
  const old = await prepareFolioExperienceArtifact(path, bundle);
  assert.equal(old.content, JSON.stringify(bundle));
  const state = { ...bundle, schema_version: 'folio.experience_bundle.v3', state_keys: ['drafts'] };
  const artifact = await prepareFolioExperienceArtifact(path, state);
  assert.equal(artifact.content, JSON.stringify(state));
  await assert.rejects(() => prepareFolioExperienceArtifact(path, { ...bundle, state_keys: ['drafts'] }));
  await assert.rejects(() => prepareFolioExperienceArtifact(path, { ...state, state_keys: [] }));
  await assert.rejects(() => prepareFolioExperienceArtifact(path, { ...state, state_keys: ['drafts', 'drafts'] }));
  const composed = { ...state, search_resource_keys: ['records'] };
  assert.ok((await prepareFolioExperienceArtifact(path, composed)).content.includes('search_resource_keys'));
  await assert.rejects(() => prepareFolioExperienceArtifact(path, { ...state, search_resource_keys: ['undeclared'] }));
});
