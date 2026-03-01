export namespace Repository {
  export type UpdateProductCategoryParams = {
    id: number;
    platformId: number;
    name?: string;
    parentId: number | null;
    isActive?: boolean;
  };

  export type ProductServiceProductCategory = {
    id: number;
    name: string;
    isActive: boolean;
    parentId: number | null;
    left: number;
    right: number;
    isLeaf?: boolean | number;
    createdAt: Date;
    updatedAt: Date;
  };
}
