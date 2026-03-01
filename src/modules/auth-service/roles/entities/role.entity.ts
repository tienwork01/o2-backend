import { AuthServiceRole } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';

export class RoleEntity implements AuthServiceRole {
  @ApiProperty()
    id: number;

  @ApiProperty()
    platformId: number;

  @ApiProperty()
    name: string;

  @ApiProperty()
    description: string;

  @ApiProperty()
    createdAt: Date;

  @ApiProperty()
    updatedAt: Date;

  @ApiProperty()
    isActive: boolean;
}
