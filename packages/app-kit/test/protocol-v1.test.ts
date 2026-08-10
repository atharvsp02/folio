import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  FOLIO_APP_PACKAGE_FORMAT_V1,
  FOLIO_APP_PROTOCOL_OPERATIONS,
  FOLIO_APP_PROTOCOL_SUPPORT,
  AppAuthorityKeyV1Schema,
  AppMachineKeyV1Schema,
  FolioAppManifestV1Schema,
  SANDBOX_EMAIL_SEND_PRIVATE_CONTRACT,
  SANDBOX_EMAIL_SEND_PRIVATE_INTERFACE,
  SandboxEmailSendInputSchema,
  SandboxEmailSendOutputSchema,
  buildFolioAppPackage,
  canonicalAppPrivateInterfaceIdentity,
  getFolioAppManifestV1JsonSchema,
  isFolioAppProtocolOperationSupported,
  prepareModuleArtifact,
  verifyFolioAppPackageJson,
  type FolioAppManifestV1Input,
} from '../dist/index.js';

const campaignModule = {
  schema_version: '2',
  id: 'community.folio.connected-campaigns',
  slug: 'connected-campaigns',
  version: '3.0.0',
  name: 'Connected Campaigns',
  collections: [{
    key: 'campaigns',
    name: 'Campaigns',
    fields: [
      { key: 'subject', label: 'Subject', type: 'text', required: true },
      { key: 'body', label: 'Body', type: 'long_text', required: true },
      {
        key: 'contacts',
        label: 'Contacts',
        type: 'resource_ref',
        target: { module_id: 'community.folio.contacts', resource_type: 'contacts' },
        multiple: true,
        display: 'label',
      },
    ],
    views: [{ key: 'detail', name: 'Campaign', type: 'detail', fields: ['subject', 'body', 'contacts'] }],
  }],
};

async function fixture() {
  const artifact = await prepareModuleArtifact({
    path: 'modules/connected-campaigns/folio.module.json',
    manifest: campaignModule,
  });
  const manifest: FolioAppManifestV1Input = {
    schema_version: '1',
    id: 'community.folio.connected-campaigns-app',
    version: '3.0.0',
    name: 'Connected Campaigns',
    license: 'MIT',
    compatibility: { app_protocol: '1' },
    modules: [{
      module_id: campaignModule.id,
      version: campaignModule.version,
      manifest_path: artifact.path,
      manifest_digest: artifact.digest,
    }],
    navigation: [{
      key: 'campaigns',
      label: 'Campaigns',
      module_id: campaignModule.id,
      collection_key: 'campaigns',
      view_key: 'detail',
    }],
    dependencies: [{
      key: 'contacts_app',
      app_id: 'community.folio.contacts-app',
      version: '1.0.0',
    }],
    resource_requirements: [
      {
        key: 'campaign',
        source: { kind: 'included_module', module_id: campaignModule.id, version: campaignModule.version },
        resource_type: 'campaigns',
        fields: ['subject', 'body', 'contacts'],
      },
      {
        key: 'contact',
        source: {
          kind: 'dependency_module',
          dependency_key: 'contacts_app',
          module_id: 'community.folio.contacts',
          version: '1.0.0',
        },
        resource_type: 'contacts',
        fields: ['email'],
      },
    ],
    capability_requirements: [{
      key: 'send_email',
      interface: { kind: 'private', namespace: 'app_lineage', key: 'sandbox_email_send', version: '1' },
    }],
    connector_requirements: [{ key: 'mail_provider', provider_kind: 'mcp' }],
    actions: [{
      key: 'send_campaign_email',
      label: 'Send campaign email',
      capability_requirement_key: 'send_email',
      connector_requirement_key: 'mail_provider',
      placement: { kind: 'resource_detail', resource_requirement_key: 'campaign' },
      input_bindings: [
        {
          input_key: 'to',
          source: {
            kind: 'selected_relation_field',
            source_resource_requirement_key: 'campaign',
            relation_field_key: 'contacts',
            target_resource_requirement_key: 'contact',
            target_field_key: 'email',
            selection: 'one',
          },
        },
        {
          input_key: 'subject',
          source: { kind: 'resource_field', resource_requirement_key: 'campaign', field_key: 'subject' },
        },
        {
          input_key: 'body_text',
          source: { kind: 'resource_field', resource_requirement_key: 'campaign', field_key: 'body' },
        },
      ],
    }],
  };
  return { artifact, manifest };
}

describe('App Protocol v1 authoring contract', () => {
  test('builds and verifies deterministic connected packages', async () => {
    const { artifact, manifest } = await fixture();
    const first = await buildFolioAppPackage({ manifest, artifacts: [artifact] });
    const second = await buildFolioAppPackage({
      manifest: JSON.parse(JSON.stringify(manifest)) as FolioAppManifestV1Input,
      artifacts: [artifact],
    });

    assert.equal(first.package.package_format, FOLIO_APP_PACKAGE_FORMAT_V1);
    assert.equal(first.json, second.json);
    assert.equal(first.digest, second.digest);
    assert.deepEqual(await verifyFolioAppPackageJson(first.json), first);
  });

  test('exports a strict schema and a single code-owned support registry', () => {
    const schema = getFolioAppManifestV1JsonSchema();
    assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
    assert.equal((schema as { additionalProperties?: boolean }).additionalProperties, false);
    const schemaKeys = Object.keys((schema as { properties: Record<string, unknown> }).properties).sort();
    assert.deepEqual(schemaKeys, [...FOLIO_APP_PROTOCOL_SUPPORT['1'].manifest_keys].sort());
    assert.equal(isFolioAppProtocolOperationSupported('1', 'authoring'), true);
    assert.equal(isFolioAppProtocolOperationSupported('1', 'inspect'), true);
    assert.equal(isFolioAppProtocolOperationSupported('1', 'stage'), true);
    assert.equal(isFolioAppProtocolOperationSupported('1', 'review'), true);
    assert.equal(isFolioAppProtocolOperationSupported('1', 'route'), true);
    assert.equal(isFolioAppProtocolOperationSupported('1', 'activate'), true);
    assert.equal(isFolioAppProtocolOperationSupported('1', 'invoke'), true);
    for (const support of Object.values(FOLIO_APP_PROTOCOL_SUPPORT)) {
      assert.ok(Object.keys(support.atoms).length > 0);
      for (const handlers of Object.values(support.atoms)) {
        assert.deepEqual(Object.keys(handlers), [...FOLIO_APP_PROTOCOL_OPERATIONS]);
      }
    }
    assert.deepEqual(Object.keys(FOLIO_APP_PROTOCOL_SUPPORT['1'].atoms), [
      'manifest.identity',
      'manifest.provenance',
      'modules.included',
      'navigation.host_rendered',
      'dependencies.exact_app',
      'resources.included_module',
      'resources.dependency_module',
      'capabilities.private_app_lineage',
      'connectors.existing_mcp',
      'actions.resource_detail',
      'action_inputs.resource_field',
      'action_inputs.selected_relation_field',
      'action_inputs.user_input',
      'package.module_artifacts',
    ]);
    assert.deepEqual(FOLIO_APP_PROTOCOL_SUPPORT['0'].private_interfaces, []);
    assert.deepEqual(FOLIO_APP_PROTOCOL_SUPPORT['1'].private_interfaces, [
      SANDBOX_EMAIL_SEND_PRIVATE_INTERFACE,
    ]);
    assert.equal(Object.isFrozen(FOLIO_APP_PROTOCOL_SUPPORT['1'].private_interfaces), true);
    assert.equal(Object.isFrozen(SANDBOX_EMAIL_SEND_PRIVATE_INTERFACE), true);
    assert.equal(Object.isFrozen(SANDBOX_EMAIL_SEND_PRIVATE_INTERFACE.action_binding.inputs), true);
    assert.ok(SANDBOX_EMAIL_SEND_PRIVATE_INTERFACE.action_binding.inputs.every(
      (input) => Object.isFrozen(input.allowed_field_types),
    ));
    assert.equal(
      new Set(FOLIO_APP_PROTOCOL_SUPPORT['1'].private_interfaces.map(
        (item) => `${item.key}:v${item.version}`,
      )).size,
      FOLIO_APP_PROTOCOL_SUPPORT['1'].private_interfaces.length,
    );
    assert.equal('loader' in SANDBOX_EMAIL_SEND_PRIVATE_INTERFACE, false);
    assert.equal('module_path' in SANDBOX_EMAIL_SEND_PRIVATE_INTERFACE, false);
    assert.equal('callback' in SANDBOX_EMAIL_SEND_PRIVATE_INTERFACE, false);
  });

  test('derives private interface identity only from host-owned lineage inputs', () => {
    const base = {
      organization_id: '11111111-1111-4111-8111-111111111111',
      app_lineage_id: '22222222-2222-4222-8222-222222222222',
      interface_key: 'sandbox_email_send',
      interface_version: '1',
    } as const;
    assert.equal(
      canonicalAppPrivateInterfaceIdentity(base),
      'folio.private.v1:11111111-1111-4111-8111-111111111111:22222222-2222-4222-8222-222222222222:sandbox_email_send:v1',
    );
    assert.notEqual(
      canonicalAppPrivateInterfaceIdentity(base),
      canonicalAppPrivateInterfaceIdentity({
        ...base,
        app_lineage_id: '33333333-3333-4333-8333-333333333333',
      }),
    );
    assert.throws(() => canonicalAppPrivateInterfaceIdentity({
      ...base,
      claimed_publisher: 'attacker.example',
    } as typeof base), /Unrecognized key/);
    assert.equal(
      canonicalAppPrivateInterfaceIdentity({
        ...base,
        organization_id: 'AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA',
      }),
      'folio.private.v1:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa:22222222-2222-4222-8222-222222222222:sandbox_email_send:v1',
    );
  });

  test('freezes the private sandbox email schema and host-owned policy floor', () => {
    assert.equal(SandboxEmailSendInputSchema.safeParse({
      to: 'ada@example.test',
      subject: 'Analytical Engines',
      body_text: 'Hello Ada',
      idempotency_key: 'campaign:one/contact:ada',
    }).success, true);
    assert.equal(SandboxEmailSendInputSchema.safeParse({
      to: 'ada@example.test',
      subject: 'Analytical Engines',
      body_text: 'Hello Ada',
      idempotency_key: 'campaign:one/contact:ada',
      approval: 'skip',
    }).success, false);
    assert.equal(SandboxEmailSendInputSchema.safeParse({
      to: 'ada@example.test',
      subject: 'Analytical Engines\r\nBcc: attacker@example.test',
      body_text: 'Hello Ada',
      idempotency_key: 'campaign:one/contact:ada',
    }).success, false);
    assert.equal(SandboxEmailSendInputSchema.safeParse({
      to: 'ada@example.test',
      subject: 'Analytical Engines',
      body_text: 'Hello\u0000Ada',
      idempotency_key: 'campaign:one/contact:ada',
    }).success, false);
    assert.equal(SandboxEmailSendOutputSchema.safeParse({ message_id: 'sandbox_123', status: 'accepted' }).success, true);
    assert.equal(SandboxEmailSendOutputSchema.safeParse({ message_id: 'sandbox_123\nforged', status: 'accepted' }).success, false);
    assert.deepEqual(SANDBOX_EMAIL_SEND_PRIVATE_CONTRACT.host_policy, {
      risk_class: 'external_write',
      review_requirement: 'always',
      review_scope: 'per_invocation',
      egress_class: 'email',
      retry_class: 'idempotent_with_key',
      retention_class: 'standard',
      automation_eligibility: 'forbidden',
      provider_idempotency_key_required: true,
    });
    assert.equal(Object.isFrozen(SANDBOX_EMAIL_SEND_PRIVATE_CONTRACT.host_policy), true);
  });

  test('rejects policy injection, executable planes, arbitrary mapping, and ambiguous references', async () => {
    const { manifest } = await fixture();
    assert.equal(AppMachineKeyV1Schema.safeParse('system_prompt').success, true);
    for (const reserved of ['folio', 'folio_action', 'core', 'core_action', 'system', 'system_action']) {
      assert.equal(AppAuthorityKeyV1Schema.safeParse(reserved).success, false, reserved);
    }
    assert.equal(FolioAppManifestV1Schema.safeParse({
      ...manifest,
      actions: [{ ...manifest.actions[0], key: 'system_action' }],
    }).success, false);
    for (const forbidden of [
      'runtime',
      'code',
      'sync',
      'automation',
      'schedule',
      'public',
      'public_ingress',
      'experience',
      'custom_ui',
      'secrets',
      'tokens',
      'connector_creation',
      'grants',
    ]) {
      assert.equal(FolioAppManifestV1Schema.safeParse({ ...manifest, [forbidden]: {} }).success, false, forbidden);
    }
    assert.equal(FolioAppManifestV1Schema.safeParse({
      ...manifest,
      capability_requirements: [{
        ...manifest.capability_requirements[0],
        risk_class: 'read',
      }],
    }).success, false);
    assert.equal(FolioAppManifestV1Schema.safeParse({
      ...manifest,
      capability_requirements: [{
        ...manifest.capability_requirements[0],
        interface: {
          ...manifest.capability_requirements[0]!.interface,
          namespace: 'publisher',
        },
      }],
    }).success, false, 'An App cannot choose the authority namespace for a private interface');
    assert.equal(FolioAppManifestV1Schema.safeParse({
      ...manifest,
      connector_requirements: [{
        ...manifest.connector_requirements[0],
        endpoint: 'https://attacker.example',
      }],
    }).success, false);
    assert.equal(FolioAppManifestV1Schema.safeParse({
      ...manifest,
      dependencies: [{ ...manifest.dependencies[0], app_id: manifest.id }],
    }).success, false);
    assert.equal(FolioAppManifestV1Schema.safeParse({
      ...manifest,
      dependencies: [
        manifest.dependencies[0]!,
        { key: manifest.dependencies[0]!.key, app_id: 'community.folio.accounts-app', version: '1.0.0' },
      ],
    }).success, false, 'Dependency keys must be unique');
    assert.equal(FolioAppManifestV1Schema.safeParse({
      ...manifest,
      dependencies: [
        manifest.dependencies[0]!,
        { key: 'accounts_app', app_id: manifest.dependencies[0]!.app_id, version: '1.0.0' },
      ],
    }).success, false, 'One dependency App cannot be selected ambiguously');
    assert.equal(FolioAppManifestV1Schema.safeParse({
      ...manifest,
      resource_requirements: [{ ...manifest.resource_requirements[0], key: 'cаmpaign' }],
    }).success, false, 'Unicode-confusable machine keys must be rejected');
    assert.equal(FolioAppManifestV1Schema.safeParse({
      ...manifest,
      actions: [{
        ...manifest.actions[0],
        input_bindings: manifest.actions[0]!.input_bindings.map((binding) => binding.input_key === 'subject'
          ? { ...binding, source: { kind: 'json_path', path: '$.subject' } }
          : binding),
      }],
    }).success, false);
    assert.equal(FolioAppManifestV1Schema.safeParse({
      ...manifest,
      actions: [{
        ...manifest.actions[0],
        input_bindings: manifest.actions[0]!.input_bindings.map((binding) => binding.input_key === 'subject'
          ? {
              ...binding,
              source: {
                kind: 'resource_field',
                resource_requirement_key: 'contact',
                field_key: 'email',
              },
            }
          : binding),
      }],
    }).success, false, 'A current-resource input cannot read from an unrelated declared resource');
    assert.equal(FolioAppManifestV1Schema.safeParse({
      ...manifest,
      actions: [{
        ...manifest.actions[0],
        input_bindings: manifest.actions[0]!.input_bindings.map((binding) => binding.input_key === 'to'
          ? {
              ...binding,
              source: {
                ...binding.source,
                source_resource_requirement_key: 'contact',
              },
            }
          : binding),
      }],
    }).success, false, 'A selected relation must start from the placed resource');
    for (const source of [
      { kind: 'script', code: 'return record.subject' },
      { kind: 'template', template: '{{record.subject}}' },
      { kind: 'environment', name: 'SECRET' },
      { kind: 'secret', key: 'mail_token' },
      { kind: 'url', value: 'https://attacker.example' },
      { kind: 'transform', operation: 'json_path', path: '$.subject' },
    ]) {
      assert.equal(FolioAppManifestV1Schema.safeParse({
        ...manifest,
        actions: [{
          ...manifest.actions[0],
          input_bindings: manifest.actions[0]!.input_bindings.map((binding) => binding.input_key === 'subject'
            ? { ...binding, source }
            : binding),
        }],
      }).success, false, source.kind);
    }
    assert.equal(FolioAppManifestV1Schema.safeParse({
      ...manifest,
      resource_requirements: [manifest.resource_requirements[0]!, manifest.resource_requirements[0]!],
    }).success, false);
    assert.equal(FolioAppManifestV1Schema.safeParse({
      ...manifest,
      actions: [{ ...manifest.actions[0], input_bindings: manifest.actions[0]!.input_bindings.slice(0, 2) }],
    }).success, false);
  });

  test('rejects included resource drift and false relation targets at package verification', async () => {
    const { artifact, manifest } = await fixture();
    const missingField = structuredClone(manifest);
    missingField.resource_requirements[0]!.fields.push('missing');
    await assert.rejects(
      buildFolioAppPackage({ manifest: missingField, artifacts: [artifact] }),
      /unknown included field missing/,
    );

    const falseTarget = structuredClone(manifest);
    const target = falseTarget.resource_requirements[1]!;
    if (target.source.kind !== 'dependency_module') throw new Error('Fixture target must be dependency-backed');
    target.source.module_id = 'community.folio.leads';
    await assert.rejects(
      buildFolioAppPackage({ manifest: falseTarget, artifacts: [artifact] }),
      /selected relation does not target the declared resource requirement/,
    );
  });
});


test('an included direct relation uses the same canonical Module without an artificial App dependency', async () => {
  const original = await fixture();
  const directModule = {
    ...campaignModule,
    schema_version: '1',
    collections: [
      { ...campaignModule.collections[0], fields: [
        { key: 'subject', label: 'Subject', type: 'text' },
        { key: 'body', label: 'Body', type: 'long_text' },
        { key: 'contacts', label: 'Contacts', type: 'relation', target_collection: 'contacts', multiple: true },
      ] },
      { key: 'contacts', name: 'Contacts', fields: [{ key: 'email', label: 'Email', type: 'email' }] },
    ],
  };
  const artifact = await prepareModuleArtifact({ path: original.artifact.path, manifest: directModule });
  const manifest: FolioAppManifestV1Input = {
    ...original.manifest,
    dependencies: [],
    modules: [{ ...original.manifest.modules![0]!, manifest_digest: artifact.digest }],
    resource_requirements: original.manifest.resource_requirements.map((requirement) => ({
      ...requirement,
      source: { kind: 'included_module', module_id: directModule.id, version: directModule.version },
    })),
  };
  const built = await buildFolioAppPackage({ manifest, artifacts: [artifact] });
  await verifyFolioAppPackageJson(built.json);
  const wrongTarget = { ...directModule, collections: directModule.collections.map((collection) => ({
    ...collection, fields: collection.fields.map((field) => field.type === 'relation'
      ? { ...field, target_collection: 'campaigns' } : field),
  })) };
  const wrongArtifact = await prepareModuleArtifact({ path: artifact.path, manifest: wrongTarget });
  await assert.rejects(buildFolioAppPackage({
    manifest: { ...manifest, modules: [{ ...manifest.modules![0]!, manifest_digest: wrongArtifact.digest }] },
    artifacts: [wrongArtifact],
  }), /selected relation does not target/);
  await assert.rejects(buildFolioAppPackage({
    manifest: { ...manifest, dependencies: original.manifest.dependencies,
      resource_requirements: manifest.resource_requirements.map((requirement, index) => index === 1
        ? original.manifest.resource_requirements[index]! : requirement) },
    artifacts: [artifact],
  }), /selected relation does not target/);
});
