export class JwtPayloadModel {
  id: number;

  platformId: number;

  phone: string;

  branchIds: number[];

  warehouseIds: number[];

  name: string;

  branches?: {
    id: number;
    name: string;
  }[];

  warehouses?: {
    id: number;
    name: string;
  }[];
  // avatarUrl: string;

  titleIds: number[];

  ipPhone?: string;

  roleIds: number[];
}
