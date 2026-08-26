import { readFileSync } from 'node:fs';

import {
  parseFolioModuleManifest,
  type FolioModuleManifestV1,
} from '@folio/shared/modules';

const contactsManifestUrl = new URL(
  '../../../../modules/bundled/contacts/folio.module.json',
  import.meta.url,
);

const contacts = parseFolioModuleManifest(
  JSON.parse(readFileSync(contactsManifestUrl, 'utf8')),
);

const bundledModules = new Map<string, FolioModuleManifestV1>([
  [contacts.slug, contacts],
]);

export function listBundledModules(): FolioModuleManifestV1[] {
  return [...bundledModules.values()];
}

export function getBundledModule(slug: string): FolioModuleManifestV1 | null {
  return bundledModules.get(slug) ?? null;
}
