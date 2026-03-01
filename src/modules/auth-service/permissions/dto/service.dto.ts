export namespace Service {
  export interface GetPermissionsParams {
    platformId: number;
    page?: number;
    pageSize?: number;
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
