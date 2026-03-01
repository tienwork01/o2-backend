export class GetUserDto {
  id: number;

  platformId: number;

  phone: string;

  branchIds: number[];

  name: string;

  avatarUrl: string;

  titleIds: number[];

  ipPhone?: string;

  roleIds: number[];
}
