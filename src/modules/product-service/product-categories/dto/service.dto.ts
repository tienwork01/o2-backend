export namespace Service {
  export type GetProductCategoriesParams = {
    platformId: number;
    parentId?: number;
    isActive?: boolean;
  };

  export type CreateCategoryParams = {
    platformId: number;
    name: string;
    parentId: number | null;
    isActive: boolean;
  };

  export type UpdateCategoryParams = {
    platformId: number;
    id: number;
    name?: string;
    parentId?: number;
    isActive?: boolean;
  };

  export type ProductCategory = {
    id: number;
    name: string;
    parentId: number | null;
    isActive: boolean;
    left: number;
    right: number;
    isLeaf?: boolean | number;
    createdAt: Date;
    updatedAt: Date;
  };
}
