export namespace Repository {
  export type FindRolesParams = {
    take: number
    skip: number
    searchRoleName?: string
    permissionIds?: number[]
    activeStatuses?: boolean[]
  };

  export type CreateRoleParams = {
    platformId: number;
    name: string
    description?: string
  };

  export type UpdateRoleParams = {
    id: number
    platformId: number
    name?: string
    description?: string
    isActive?: boolean
  };

  export type GetPermissionsByRoleIdParams = {
    roleId: number
    platformId: number
  };

  export type AddPermissionsToRoleParams = {
    platformId: number
    roleId: number
    permissionIds: number[]
  };

  export type RemovePermissionsFromRoleParams = {
    platformId: number
    roleId: number
    permissionIds: number[]
  };

  export type GetUsersInRoleParams = {
    platformId: number
    roleId: number
  };

  export type AddUsersToRoleParams = {
    platformId: number
    roleId: number
    userIds: number[]
  };

  export type RemoveUsersFromRoleParams = {
    platformId: number
    roleId: number
    userIds: number[]
  };
}
