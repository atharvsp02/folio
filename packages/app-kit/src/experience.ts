import { z } from 'zod';
import {FolioExperienceRecordIntakeSchema} from './record-intake.js';
import {FolioImplementedExperienceCapabilitySchema} from './experience-capabilities.js';

/** Closed, candidate App Protocol v3 Experience artifact. The Kit dispatcher
 * owns package integration; this leaf never executes author bytes on install. */
export const FOLIO_EXPERIENCE_BUNDLE_VERSION = 'folio.experience_bundle.v1' as const;
export const FOLIO_EXPERIENCE_BRIDGE_VERSION = 'folio.experience_bridge.v1' as const;
export const FOLIO_EXPERIENCE_RENDERER_VERSION = 'folio.trusted_renderer.v1' as const;
export const FOLIO_EXPERIENCE_RENDERER_V2_VERSION = 'folio.trusted_renderer.v2' as const;
export const FOLIO_EXPERIENCE_MEDIA_TYPE = 'application/vnd.folio.experience+json' as const;

const MAX_BUNDLE_BYTES = 128 * 1024;
// Leaves room inside the 128 KiB bundle for JSON escaping and the other fields.
const MAX_WORKER_BYTES = 112 * 1024;
const MAX_REFERENCES = 16;
const encoder = new TextEncoder();
const digestSchema = z.string().regex(/^sha256:[a-f0-9]{64}$/);
const keySchema = z.string().regex(/^[a-z][a-z0-9_]{0,47}$/);

const experiencePathSchema = z.string().min(1).max(240)
  .regex(/^experiences\/[a-z0-9][a-z0-9._/-]*\.json$/)
  .refine((path) => !path.split('/').some((part) =>
    part === '' || part === '.' || part === '..' || part === '.git' || part === 'node_modules'));

const uniqueKeys = z.array(keySchema).max(MAX_REFERENCES)
  .refine((items) => new Set(items).size === items.length, 'Keys must be unique')
  .refine((items) => items.every((item, index) => index === 0 || items[index - 1]! < item),
    'Keys must be sorted');

/** Only implemented host profiles may be pinned in an installed reference.
 * Other public profile schemas remain declarations until their adapters ship. */
export const FolioExperienceRendererProfileSchema = z.strictObject({
  renderer_version: z.enum([FOLIO_EXPERIENCE_RENDERER_VERSION, FOLIO_EXPERIENCE_RENDERER_V2_VERSION]),
  capabilities: z.array(FolioImplementedExperienceCapabilitySchema)
    .min(1).max(FolioImplementedExperienceCapabilitySchema.options.length).refine(values => new Set(values).size === values.length, 'Capabilities must be unique').optional(),
}).refine(value => value.renderer_version === FOLIO_EXPERIENCE_RENDERER_VERSION
  ? value.capabilities === undefined : value.capabilities !== undefined,
  'Renderer v2 requires implemented capabilities; v1 cannot declare capabilities');
export type FolioExperienceRendererProfile = z.infer<typeof FolioExperienceRendererProfileSchema>;
export const FolioExperienceReferenceSchema = z.strictObject({
  artifact_path: experiencePathSchema,
  artifact_digest: digestSchema,
  bridge_version: z.literal(FOLIO_EXPERIENCE_BRIDGE_VERSION),
  ...FolioExperienceRendererProfileSchema.shape,
}).refine(value => FolioExperienceRendererProfileSchema.safeParse({ renderer_version: value.renderer_version,
  ...(value.capabilities === undefined ? {} : { capabilities: value.capabilities }) }).success,
  'Unsupported Experience renderer profile');
export type FolioExperienceReference = z.infer<typeof FolioExperienceReferenceSchema>;

export const FolioExperienceBackgroundRefreshDescriptionSchema = z.string().min(1).max(500)
  .regex(/\S/u).regex(/^[^\u0000-\u001f\u007f<>]+$/u);

const bundleFields = {
  worker_source: z.string().min(1), entry_view: keySchema,
  resource_keys: uniqueKeys, action_keys: uniqueKeys,
  background_refresh_description: FolioExperienceBackgroundRefreshDescriptionSchema.optional(),
};
const bundleV1 = z.strictObject({ schema_version: z.literal(FOLIO_EXPERIENCE_BUNDLE_VERSION), ...bundleFields });
const bundleV2 = z.strictObject({ schema_version: z.literal('folio.experience_bundle.v2'), ...bundleFields,
  search_resource_keys: uniqueKeys.refine(keys => keys.length > 0),
}).refine(value => value.search_resource_keys.every(key => value.resource_keys.includes(key)),
  'Search keys must be declared resource keys');
const bundleV3 = z.strictObject({ schema_version: z.literal('folio.experience_bundle.v3'), ...bundleFields,
  state_keys: uniqueKeys, record_store_keys:uniqueKeys.refine(keys=>keys.length>0).optional(),
  search_resource_keys: uniqueKeys.refine(keys => keys.length > 0).optional(),
}).refine(value => !value.search_resource_keys || value.search_resource_keys.every(key => value.resource_keys.includes(key)),
  'Search keys must be declared resource keys').refine(value=>value.state_keys.length>0||Boolean(value.record_store_keys?.length),
  'Bundle v3 requires private state or app-owned record stores');
const bundleV4=z.strictObject({...bundleV3.shape,schema_version:z.literal('folio.experience_bundle.v4'),record_intakes:z.array(FolioExperienceRecordIntakeSchema).length(1)})
 .refine(value=>!value.search_resource_keys||value.search_resource_keys.every(key=>value.resource_keys.includes(key)),'Search keys must be declared resource keys')
 .refine(value=>value.state_keys.length>0||Boolean(value.record_store_keys?.length),'Bundle v4 requires app-owned records')
 .refine(value=>value.record_intakes.every(intake=>value.record_store_keys?.includes(intake.store_key)),'Intake stores must be declared');
export const FolioExperienceBundleSchema = z.union([bundleV1, bundleV2, bundleV3,bundleV4]).superRefine((value, ctx) => {
  if (encoder.encode(value.worker_source).byteLength > MAX_WORKER_BYTES) {
    ctx.addIssue({ code: 'custom', path: ['worker_source'], message: 'Worker source exceeds 112 KiB' });
  }
});
export type FolioExperienceBundle = z.infer<typeof FolioExperienceBundleSchema>;

export const FolioExperienceArtifactSchema = z.strictObject({
  path: experiencePathSchema,
  media_type: z.literal(FOLIO_EXPERIENCE_MEDIA_TYPE),
  content: z.string(),
  byte_length: z.number().int().nonnegative().max(MAX_BUNDLE_BYTES),
  digest: digestSchema,
});
export type FolioExperienceArtifact = z.infer<typeof FolioExperienceArtifactSchema>;

function canonicalBundleJson(input: unknown): string {
  const bundle = FolioExperienceBundleSchema.parse(input);
  const content = JSON.stringify({
    schema_version: bundle.schema_version,
    worker_source: bundle.worker_source,
    entry_view: bundle.entry_view,
    resource_keys: bundle.resource_keys,
    action_keys: bundle.action_keys,
    ...(bundle.background_refresh_description === undefined ? {} : {background_refresh_description: bundle.background_refresh_description}),
    ...((bundle.schema_version === 'folio.experience_bundle.v2' || (bundle.schema_version === 'folio.experience_bundle.v3'||bundle.schema_version === 'folio.experience_bundle.v4') && bundle.search_resource_keys) ? { search_resource_keys: bundle.search_resource_keys } : {}),
    ...((bundle.schema_version === 'folio.experience_bundle.v3'||bundle.schema_version === 'folio.experience_bundle.v4') ? { state_keys: bundle.state_keys } : {}),
    ...((bundle.schema_version === 'folio.experience_bundle.v3'||bundle.schema_version === 'folio.experience_bundle.v4') && bundle.record_store_keys ? {record_store_keys:bundle.record_store_keys} : {}),
    ...(bundle.schema_version==='folio.experience_bundle.v4'?{record_intakes:bundle.record_intakes}:{}),
  });
  if (encoder.encode(content).byteLength > MAX_BUNDLE_BYTES) {
    throw new Error('Experience bundle exceeds 128 KiB');
  }
  return content;
}

async function sha256(content: string): Promise<string> {
  const bytes = encoder.encode(content);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return 'sha256:' + Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function prepareFolioExperienceArtifact(
  path: string, bundle: unknown,
): Promise<FolioExperienceArtifact> {
  const parsedPath = experiencePathSchema.parse(path);
  const content = canonicalBundleJson(bundle);
  return FolioExperienceArtifactSchema.parse({
    path: parsedPath, media_type: FOLIO_EXPERIENCE_MEDIA_TYPE,
    content, byte_length: encoder.encode(content).byteLength, digest: await sha256(content),
  });
}

export async function verifyFolioExperienceArtifact(
  referenceInput: unknown, artifactInput: unknown,
): Promise<FolioExperienceBundle> {
  const reference = FolioExperienceReferenceSchema.parse(referenceInput);
  const artifact = FolioExperienceArtifactSchema.parse(artifactInput);
  if (reference.artifact_path !== artifact.path || reference.artifact_digest !== artifact.digest) {
    throw new Error('Experience artifact reference mismatch');
  }
  if (encoder.encode(artifact.content).byteLength !== artifact.byte_length) {
    throw new Error('Experience artifact byte length mismatch');
  }
  let raw: unknown;
  try { raw = JSON.parse(artifact.content) as unknown; }
  catch { throw new Error('Experience artifact is not JSON'); }
  const canonical = canonicalBundleJson(raw);
  if (canonical !== artifact.content || await sha256(canonical) !== artifact.digest) {
    throw new Error('Experience artifact digest or canonical bytes mismatch');
  }
  const bundle=FolioExperienceBundleSchema.parse(raw);
  if(bundle.schema_version==='folio.experience_bundle.v4'&&!reference.capabilities?.includes('record_intake.mailto.v1'))throw Error('EXPERIENCE_CAPABILITY_UNAVAILABLE');
  return bundle;
}
