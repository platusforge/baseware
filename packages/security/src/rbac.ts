export type ResolvedPermissions = {
  isAdmin: boolean;
  /** Empty array = all pages (legacy open mode). Non-empty = allowlist. */
  allowedPages: string[];
  /** False blocks everything (except admins). */
  configured: boolean;
};

/**
 * Page-level RBAC resolution: admin bypass > configured:false block >
 * empty allowlist (legacy open mode) > key match.
 */
export function canAccessPage(permission: ResolvedPermissions, keys: string[]): boolean {
  if (permission.isAdmin) return true;
  if (permission.configured === false) return false;
  const allowed = permission.allowedPages ?? [];
  if (allowed.length === 0) return true;
  return keys.some((key) => allowed.includes(key));
}
