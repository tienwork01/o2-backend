import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { Permission } from '@n-constants';
import { DoctorAdviceService } from './doctor-advice.service';
import { FilterDoctorAdviceDto } from './dto/filter-doctor-advice.dto';
import { CreateDoctorAdviceDto } from './dto/create-doctor-advice.dto';
import { UpdateDoctorAdviceDto } from './dto/update-doctor-advice.dto';

@Controller('doctor-advices')
@ApiTags('Doctor-advices')
export class DoctorAdviceController {
  constructor(private readonly doctorAdviceService: DoctorAdviceService) { }

  @Get()
  @Permissions([Permission.GET_DOCTOR_ADVICES])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterDoctorAdviceDto,
  ) {
    const { platformId, id: creatorId } = user;
    return this.doctorAdviceService.findAll(platformId, creatorId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_DOCTOR_ADVICE])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() createDoctorAdviceDto: CreateDoctorAdviceDto,
  ) {
    return this.doctorAdviceService.create(user, createDoctorAdviceDto);
  }

  @Get(':id')
  @Permissions([Permission.GET_DOCTOR_ADVICE])
  @AuthClaims()
  async getById(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.doctorAdviceService.getById(platformId, id);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_DOCTOR_ADVICE])
  @AuthClaims()
  async update(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() data: UpdateDoctorAdviceDto,
  ) {
    return this.doctorAdviceService.update(user, id, data);
  }
}
