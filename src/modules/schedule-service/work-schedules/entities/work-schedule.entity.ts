import { ScheduleServiceSchedule } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';

export class WorkScheduleEntity implements ScheduleServiceSchedule {
  @ApiProperty()
    id: number;

  @ApiProperty()
    platformId: number;

  @ApiProperty()
    branchId: number;

  @ApiProperty()
    titleId: number;

  @ApiProperty()
    staffId: number;

  @ApiProperty()
    username: string;

  @ApiProperty()
    avatarUrl: string;

  @ApiProperty()
    phone: string;

  @ApiProperty()
    date: Date;

  @ApiProperty()
    shiftId: number;

  @ApiProperty()
    isBookable: boolean;

  @ApiProperty()
    numberCustomers: number;

  @ApiProperty()
    createdAt: Date;

  @ApiProperty()
    updatedAt: Date;

  @ApiProperty()
    isActive: boolean;
}
