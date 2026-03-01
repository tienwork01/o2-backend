export namespace Repository {
  export type FindListUserParams = {
    platformId: number
    searchQuery?: string // search by name, phone or email
    categoryIdsGroupByType?: number[][]
    roleIds?: number[]
    staffIds?: number[]
    limit?: number
    offset?: number
    statuses?: boolean[] // filter by active status (true, false), default is [true]
    isPharmacist?: boolean // filter by pharmacist staff (Dược sĩ tư vấn)
  };

  export type FindUserByPhone = {
    phone: string
    platformId: number
    enrichPermission?: boolean // get permission of user
    statuses?: boolean[] // filter by active status (true, false), default is [true]
  };

  export type FindUserByIdParams = {
    id: number
    enrichRole?: boolean // get roles of user
    statuses?: boolean[] // filter by active status (true, false), default is [true]
  };
}
