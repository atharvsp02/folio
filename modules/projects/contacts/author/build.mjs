import { buildFolioAppPackage, prepareModuleArtifact } from '@folio/app-kit';
import { buildContactsCrmManifest, CRM_APP_VERSIONS } from './manifest.mjs';

export async function buildContactsCrmPackage(module, { connected = true, appVersion = connected ? CRM_APP_VERSIONS.connected : CRM_APP_VERSIONS.base } = {}) {
  const artifact = await prepareModuleArtifact({ path: 'modules/contacts/folio.module.json', manifest: module });
  return buildFolioAppPackage({ manifest: buildContactsCrmManifest(module, artifact, { connected, appVersion }), artifacts: [artifact] });
}
