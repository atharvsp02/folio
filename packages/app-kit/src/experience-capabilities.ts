import { z } from 'zod';
import { parseTrustedRichtextHtml, parseBasicRichtextHtml } from './safe-rich-text.js';

/** Candidate public UI profiles. A declaration is not a host capability grant. */
export const FOLIO_EXPERIENCE_CAPABILITIES_VERSION = 'folio.experience_capabilities.v1' as const;
export const FOLIO_EXPERIENCE_VIEW_VERSION = 'folio.experience_view.v2' as const;
export const FOLIO_RESOURCE_DOCUMENT_VERSION = 'folio.resource_document.v1' as const;
export const FOLIO_EXPERIENCE_UI_BUDGETS = Object.freeze({
  richtext_characters: 256 * 1024, richtext_bytes: 480 * 1024,
  files: 32, file_bytes: 25 * 1024 * 1024, total_file_bytes: 25 * 1024 * 1024,
});
const key = z.string().regex(/^[a-z][a-z0-9_]{0,47}$/);
const nodeId = z.string().regex(/^[a-z][a-z0-9_]{0,63}$/);
// Existing workspace record IDs are opaque to authors; provider IDs/URLs are not locators.
const recordId = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
export const FolioExperienceCapabilitySchema = z.enum([
  'menu.v1', 'resource_document.v1', 'richtext_field.v1', 'file_field.v1', 'resource_refresh.v1',
  'record_form.v1','record_form_seed.v1', 'record_form.v2','record_form.v3','repeated_fields.v1', 'record_document.v1','record_document_policy.v1','record_initial_change.v1','record_change_parameters.v1','record_form_presentation.v1','record_intake.mailto.v1','local_job.v1','keyboard_controls.v1','record_mirror.v1',
]);
export type FolioExperienceCapability = z.infer<typeof FolioExperienceCapabilitySchema>;
/** Refresh has a public declaration but no installable renderer adapter yet. */
export const FolioImplementedExperienceCapabilitySchema = FolioExperienceCapabilitySchema.exclude(['resource_refresh.v1']);
const capabilities = z.array(FolioExperienceCapabilitySchema).max(FolioExperienceCapabilitySchema.options.length)
  .refine(values => new Set(values).size === values.length, 'Capabilities must be unique');
export const FolioExperienceCapabilitiesSchema = z.strictObject({
  schema_version: z.literal(FOLIO_EXPERIENCE_CAPABILITIES_VERSION),
  view_version: z.literal(FOLIO_EXPERIENCE_VIEW_VERSION), capabilities,
});
export type FolioExperienceCapabilities = z.infer<typeof FolioExperienceCapabilitiesSchema>;
export const FolioExperienceCapabilityRequestSchema = z.strictObject({
  schema_version: z.literal(FOLIO_EXPERIENCE_CAPABILITIES_VERSION),
  view_version: z.literal(FOLIO_EXPERIENCE_VIEW_VERSION), required: capabilities, optional: capabilities,
}).refine(value => !value.required.some(capability => value.optional.includes(capability)),
  'Required and optional capabilities must be disjoint');
export type FolioExperienceCapabilityRequest = z.infer<typeof FolioExperienceCapabilityRequestSchema>;
/** Closed version negotiation: unsupported required profiles fail before mounting. */
export function negotiateFolioExperienceCapabilities(requestInput: unknown, hostInput: unknown): FolioExperienceCapabilities {
  const request = FolioExperienceCapabilityRequestSchema.parse(requestInput);
  const host = FolioExperienceCapabilitiesSchema.parse(hostInput);
  if (request.required.some(capability => !host.capabilities.includes(capability))) {
    throw new Error('EXPERIENCE_CAPABILITY_UNAVAILABLE');
  }
  return FolioExperienceCapabilitiesSchema.parse({ schema_version: FOLIO_EXPERIENCE_CAPABILITIES_VERSION,
    view_version: host.view_version, capabilities: [...request.required,
      ...request.optional.filter(capability => host.capabilities.includes(capability))] });
}

/** The host resolves, sanitizes and presents this resource using the current session.
 * This node grants no network, remote-image, attachment or credential authority. */
export const FolioExperienceResourceDocumentNodeSchema = z.strictObject({
  kind: z.literal('resource_document'), id: nodeId,
  profile_version: z.literal(FOLIO_RESOURCE_DOCUMENT_VERSION), resource_key: key, record_id: recordId,
  printable: z.boolean().optional(), print_control_id: nodeId.optional(),
}).refine(value => value.print_control_id === undefined || value.printable === true,
  'Linked print controls require printable documents');
export type FolioExperienceResourceDocumentNode = z.infer<typeof FolioExperienceResourceDocumentNodeSchema>;

/** Maximum declarations are reviewed with the package; they never widen host budgets.
 * Links and inline media use the selected closed profile, never a nativeLinks flag. */
export const FolioExperienceRichtextFieldProfileSchema = z.strictObject({
  profile_version: z.literal('folio.richtext_field.v1'),
  format: z.literal('safe_compose_html'),
  max_characters: z.number().int().positive().max(FOLIO_EXPERIENCE_UI_BUDGETS.richtext_characters),
  max_bytes: z.number().int().positive().max(FOLIO_EXPERIENCE_UI_BUDGETS.richtext_bytes),
  links: z.enum(['none', 'host_validated']), inline_images: z.enum(['none', 'host_files']),
});
export type FolioExperienceRichtextFieldProfile = z.infer<typeof FolioExperienceRichtextFieldProfileSchema>;
export const FolioExperienceFileFieldProfileSchema = z.strictObject({
  profile_version: z.literal('folio.file_field.v1'),
  max_files: z.number().int().positive().max(FOLIO_EXPERIENCE_UI_BUDGETS.files),
  max_file_bytes: z.number().int().positive().max(FOLIO_EXPERIENCE_UI_BUDGETS.file_bytes),
  max_total_bytes: z.number().int().positive().max(FOLIO_EXPERIENCE_UI_BUDGETS.total_file_bytes),
  purpose: z.enum(['attachment', 'inline_raster']),
}).refine(value => value.max_file_bytes <= value.max_total_bytes, 'File limit exceeds total budget');
export type FolioExperienceFileFieldProfile = z.infer<typeof FolioExperienceFileFieldProfileSchema>;
export const FolioExperienceFileReferenceSchema = z.strictObject({ file_id: recordId });
export type FolioExperienceFileReference = z.infer<typeof FolioExperienceFileReferenceSchema>;

/** Implemented selection: the bridge and existing governed state/file custody
 * remain bounded independently of the larger declaration ceilings above. */
export const FOLIO_EXPERIENCE_CONTROL_BUDGETS = Object.freeze({
  richtext_characters: 4096, richtext_bytes: 16384, draft_bytes: 16384,
  files: 8, file_bytes: 2 * 1024 * 1024, total_file_bytes: 8 * 1024 * 1024,
});
export const FolioExperienceRichtextValueSchema = z.strictObject({
  html: z.string().max(FOLIO_EXPERIENCE_CONTROL_BUDGETS.richtext_characters),
  plain_text: z.string().max(FOLIO_EXPERIENCE_CONTROL_BUDGETS.richtext_characters),
});
export const FolioExperienceRichtextFieldNodeSchema = z.strictObject({
  kind: z.literal('richtext_field'), id: nodeId, label: z.string().min(1).max(128),
  profile: FolioExperienceRichtextFieldProfileSchema,
  value: FolioExperienceRichtextValueSchema, disabled: z.boolean().optional(),
}).superRefine((node, ctx) => {
  const p = node.profile, v = node.value;
  try {
    if (p.max_characters > FOLIO_EXPERIENCE_CONTROL_BUDGETS.richtext_characters
      || p.max_bytes > FOLIO_EXPERIENCE_CONTROL_BUDGETS.richtext_bytes || p.inline_images !== 'none'
      || v.html.length > p.max_characters || v.plain_text.length > p.max_characters
      || new TextEncoder().encode(JSON.stringify(v)).byteLength > p.max_bytes) throw Error();
    if (v.html !== '') {
      const parse = p.links === 'host_validated' ? parseTrustedRichtextHtml : parseBasicRichtextHtml;
      if (parse(v.html, { maxCharacters: p.max_characters, maxBytes: p.max_bytes }).plainText !== v.plain_text) throw Error();
    } else if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u2028\u2029\ud800-\udfff]/u.test(v.plain_text)) throw Error();
  } catch { ctx.addIssue({ code: 'custom', message: 'Unsupported richtext selection or mismatched HTML/plain pair' }); }
});
export type FolioExperienceRichtextFieldNode = z.infer<typeof FolioExperienceRichtextFieldNodeSchema>;
export const FolioExperienceFileFieldNodeSchema = z.strictObject({
  kind: z.literal('file_field'), id: nodeId, label: z.string().min(1).max(128),
  state_key: key, record_id: recordId, expected_revision: z.number().int().min(1).max(2147483646),
  profile: FolioExperienceFileFieldProfileSchema, disabled: z.boolean().optional(),
}).refine(node => node.profile.purpose === 'attachment'
  && node.profile.max_files <= FOLIO_EXPERIENCE_CONTROL_BUDGETS.files
  && node.profile.max_file_bytes <= FOLIO_EXPERIENCE_CONTROL_BUDGETS.file_bytes
  && node.profile.max_total_bytes <= FOLIO_EXPERIENCE_CONTROL_BUDGETS.total_file_bytes,
  'Unsupported file custody selection');
export type FolioExperienceFileFieldNode = z.infer<typeof FolioExperienceFileFieldNodeSchema>;
export const FolioExperienceResourceRefreshNodeSchema = z.strictObject({
  kind: z.literal('resource_refresh'), id: nodeId, label: z.string().min(1).max(128),
  resource_key: key, record_id: recordId.optional(), disabled: z.boolean().optional(),
});
export type FolioExperienceResourceRefreshNode = z.infer<typeof FolioExperienceResourceRefreshNodeSchema>;

/** Refresh is an explicit runtime request, not an alias for rereading a saved row. */
export const FolioExperienceResourceRefreshRequestSchema = z.strictObject({
  schema_version: z.literal('folio.experience_resource_refresh.v1'), operation: z.literal('refresh'),
  record_id: recordId.optional(),
});
export type FolioExperienceResourceRefreshRequest = z.infer<typeof FolioExperienceResourceRefreshRequestSchema>;
export const FolioExperienceResourceFreshnessSchema = z.strictObject({
  schema_version: z.literal('folio.experience_resource_freshness.v1'),
  status: z.enum(['unknown', 'current', 'stale', 'refreshing', 'failed']),
  observed_at: z.iso.datetime().nullable(), revision: z.string().min(1).max(128).nullable(),
}).refine(value => value.status !== 'current' || value.observed_at !== null,
  'Current data requires a host observation time');
export type FolioExperienceResourceFreshness = z.infer<typeof FolioExperienceResourceFreshnessSchema>;
