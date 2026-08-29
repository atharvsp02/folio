import { and, eq } from 'drizzle-orm';
import { agentEmployees } from '@folio/db/schema';

export const FOLIE_EMAIL = 'folio-agent@system.local';
export const FOLIE_NAME = 'Folie';
export const FOLIE_SYSTEM_EMPLOYEE_SLUG = 'folie-system';
export const FOLIE_SYSTEM_RUNTIME_KIND = 'folie_system';

type FolieEmployeeIdentity = {
  slug?: string | null;
  runtime_kind?: string | null;
  is_byoa?: boolean | null;
};

/**
 * Folie is an internal principal, not a runtime-kind label. All three fields
 * are required so a forged or legacy external row cannot inherit Folie's
 * deleted-row and trust-policy exceptions by setting runtime_kind alone.
 */
export function isCanonicalFolieEmployee(
  employee: FolieEmployeeIdentity | null | undefined,
): boolean {
  return employee?.runtime_kind === FOLIE_SYSTEM_RUNTIME_KIND
    && employee.slug === FOLIE_SYSTEM_EMPLOYEE_SLUG
    && employee.is_byoa === false;
}

export function canonicalFolieEmployeeCondition() {
  return and(
    eq(agentEmployees.runtime_kind, FOLIE_SYSTEM_RUNTIME_KIND),
    eq(agentEmployees.slug, FOLIE_SYSTEM_EMPLOYEE_SLUG),
    eq(agentEmployees.is_byoa, false),
  );
}

export function isReservedFolieEmployeeSlug(slug: string): boolean {
  return slug === FOLIE_SYSTEM_EMPLOYEE_SLUG;
}

export function isReservedFolieRuntimeKind(runtimeKind: string): boolean {
  return runtimeKind === FOLIE_SYSTEM_RUNTIME_KIND;
}
