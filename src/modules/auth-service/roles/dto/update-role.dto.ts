import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsNumber, IsOptional } from 'class-validator';
import { CreateRoleDto } from './create-role.dto';

export class UpdateRoleDto extends PartialType(CreateRoleDto) {
  @ApiProperty({
    example: true,
  })
  @IsOptional()
    isActive?: boolean;
}

export class ModifyUsersOfRoleDto {
  @ApiProperty({
    example: [1, 2],
    required: true,
  })
  @IsNumber({}, { each: true })
    userIds: number[];
}

export class ModifyPermissionsOfRoleDto {
  @ApiProperty({
    example: [1, 2],
    required: true,
  })
  @IsNumber({}, { each: true })
    permissionIds: number[];
}

export class AddUsersToRoleDto extends ModifyUsersOfRoleDto {}

export class RemoveUsersFromRoleDto extends ModifyUsersOfRoleDto {}

export class AddPermissionsToRoleDto extends ModifyPermissionsOfRoleDto {}

export class RemovePermissionsFromRoleDto extends ModifyPermissionsOfRoleDto {}
