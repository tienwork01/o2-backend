import { ApiProperty } from '@nestjs/swagger';
import { $Enums, AuthServicePermission } from '@prisma/client';

export class PermissionEntity implements AuthServicePermission {
  @ApiProperty()
    id: number;

  @ApiProperty()
    platformId: number;

  @ApiProperty()
    name: string;

  @ApiProperty()
    description: string;

  @ApiProperty()
    code: $Enums.PermissionNameType;

  @ApiProperty()
    screen: string | null;

  @ApiProperty()
    isActive: boolean;

  @ApiProperty()
    createdAt: Date;

  @ApiProperty()
    updatedAt: Date;
}
