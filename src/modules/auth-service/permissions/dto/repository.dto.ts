export namespace Repository {
  export interface GetPermissionsParams {
    platformId: number;
    limit?: number;
    offset?: number;
    search?: string;
    screens?: string[];
  }

  export interface UpdatePermissionParams {
    platformId: number;
    permissionId: number;
    name?: string;
    description?: string;
  }
}
