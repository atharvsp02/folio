import { readFile } from 'node:fs/promises';
import {
  buildFolioAppPackage,
  prepareModuleArtifact,
  type FolioAppManifestV0Input,
  type FolioAppManifestV1Input,
  type FolioAppManifestV2Input,
} from '@folio/app-kit';
import type { FolioModuleManifestV2Input } from '@folio/shared';

type ProofDirectory =
  | 'resource-participation-contacts-app'
  | 'resource-participation-campaigns-app'
  | 'connected-resource-campaigns-app';

async function loadProofSource<TManifest extends FolioAppManifestV0Input | FolioAppManifestV1Input>(
  directory: ProofDirectory,
): Promise<Readonly<{
  manifest: TManifest;
  module_manifest: FolioModuleManifestV2Input;
  manifest_path: string;
}>> {
  const root = new URL(`../../../../examples/${directory}/`, import.meta.url);
  const manifest = JSON.parse(await readFile(new URL('folio.app.json', root), 'utf8')) as TManifest;
  const reference = manifest.modules?.[0];
  if (!reference) throw new Error(`${directory} must contain one Module reference`);
  const moduleManifest = JSON.parse(
    await readFile(new URL(reference.manifest_path, root), 'utf8'),
  ) as FolioModuleManifestV2Input;
  const artifact = await prepareModuleArtifact({
    path: reference.manifest_path,
    manifest: moduleManifest,
  });
  if (artifact.digest !== reference.manifest_digest) {
    throw new Error(`${directory} Module digest is stale`);
  }
  return {
    manifest,
    module_manifest: moduleManifest,
    manifest_path: reference.manifest_path,
  };
}

async function buildExactV0(
  directory: Extract<ProofDirectory, 'resource-participation-contacts-app' | 'resource-participation-campaigns-app'>,
) {
  const source = await loadProofSource<FolioAppManifestV0Input>(directory);
  const artifact = await prepareModuleArtifact({
    path: source.manifest_path,
    manifest: source.module_manifest,
  });
  return buildFolioAppPackage({ manifest: source.manifest, artifacts: [artifact] });
}

export function buildPhase5DependencyAppPackage() {
  return buildExactV0('resource-participation-contacts-app');
}

export async function buildPhase5ConnectedAppPackage(options: {
  app_version?: string;
  module_version?: string;
  add_campaign_code?: boolean;
} = {}) {
  const source = await loadProofSource<FolioAppManifestV1Input>('connected-resource-campaigns-app');
  const moduleVersion = options.module_version ?? source.module_manifest.version;
  const moduleManifest: FolioModuleManifestV2Input = {
    ...source.module_manifest,
    version: moduleVersion,
    collections: source.module_manifest.collections.map((collection, index) => ({
      ...collection,
      fields: [
        ...collection.fields,
        ...(index === 0 && options.add_campaign_code
          ? [{ key: 'campaign_code', label: 'Campaign code', type: 'text' as const }]
          : []),
      ],
    })),
  };
  const artifact = await prepareModuleArtifact({
    path: source.manifest_path,
    manifest: moduleManifest,
  });
  const reference = source.manifest.modules?.[0];
  if (!reference) throw new Error('Connected Campaigns must contain one Module reference');
  const manifest: FolioAppManifestV1Input = {
    ...source.manifest,
    version: options.app_version ?? source.manifest.version,
    modules: [{
      ...reference,
      version: moduleVersion,
      manifest_digest: artifact.digest,
    }],
    resource_requirements: source.manifest.resource_requirements.map((requirement) => (
      requirement.source.kind === 'included_module'
        ? {
            ...requirement,
            source: { ...requirement.source, version: moduleVersion },
            fields: [
              ...requirement.fields,
              ...(options.add_campaign_code ? ['campaign_code'] : []),
            ],
          }
        : requirement
    )),
  };
  return buildFolioAppPackage({ manifest, artifacts: [artifact] });
}

export function buildPhase5ConnectedPredecessorAppPackage() {
  return buildExactV0('resource-participation-campaigns-app');
}

export async function buildTrackAAutomatedConnectedAppPackage(options: {
  app_version?: string;
} = {}) {
  const connected = await buildPhase5ConnectedAppPackage({
    app_version: options.app_version,
  });
  const manifest: FolioAppManifestV2Input = {
    ...connected.package.manifest,
    schema_version: '2',
    compatibility: { app_protocol: '2' },
    automation_requests: [{
      key: 'daily_campaign_send',
      label: 'Send campaign daily',
      trigger: { kind: 'daily_local_time' },
      action_key: 'send_campaign_email',
    }],
  };
  return buildFolioAppPackage({ manifest, artifacts: connected.package.artifacts });
}

/** Exercise the distributable CRM package, built from the canonical bundled manifest. */
export async function buildDirectRelationConnectedAppPackage() {
  const { buildContactsCrmApp } = await import('../../../../scripts/build-crm-app.mts');
  return buildContactsCrmApp();
}
