import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parseSupportedFolioModuleManifest } from '../../shared/src/modules.js';
import {
  FolioModuleSemanticValidationError,
  prepareModuleArtifact,
  validateFolioModuleManifest,
} from '../dist/index.js';
import {
  moduleSemanticNegativeCorpus,
  validEquipmentModule,
} from './fixtures/module-semantic-negative-corpus.js';

describe('portable authoritative Module validation', () => {
  test('accepts the unrelated equipment fixture in Kit and host validation', () => {
    assert.doesNotThrow(() => parseSupportedFolioModuleManifest(validEquipmentModule));
    assert.equal(validateFolioModuleManifest(validEquipmentModule).success, true);
  });

  for (const corpusCase of moduleSemanticNegativeCorpus) {
    test(`rejects ${corpusCase.name} with host parity and actionable location`, async () => {
      const manifest = structuredClone(validEquipmentModule) as Record<string, any>;
      corpusCase.mutate(manifest);

      assert.throws(
        () => parseSupportedFolioModuleManifest(manifest),
        undefined,
        'the authoritative host schema must reject the corpus item',
      );
      const result = validateFolioModuleManifest(manifest, {
        artifactPath: 'modules/equipment/folio.module.json',
      });
      assert.equal(result.success, false, 'the packed Kit contract must agree with the host');
      if (result.success) return;
      assert.ok(result.issues.length > 0);
      assert.equal(result.issues[0]?.artifact_path, 'modules/equipment/folio.module.json');
      assert.match(result.issues.map((issue) => issue.field_path).join('\n'), corpusCase.expectedPath);
      assert.ok(result.issues.every((issue) => issue.reason.length > 0));
      assert.ok(result.issues.every((issue) => issue.correction.length > 0));

      await assert.rejects(
        prepareModuleArtifact({
          path: 'modules/equipment/folio.module.json',
          manifest,
        }),
        (error: unknown) => error instanceof FolioModuleSemanticValidationError
          && error.issues[0]?.artifact_path === 'modules/equipment/folio.module.json',
      );
    });
  }
});
