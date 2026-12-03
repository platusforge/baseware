import type { ResolvedPermissions } from "@baseware/security";

export type { ResolvedPermissions };

export type IPermissionRepository = {
  resolve: (userId: string) => Promise<ResolvedPermissions>;
};
