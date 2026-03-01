import {
  Controller, Post, Body, Patch, Param, ParseIntPipe,
  Query,
  Get,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthClaims, Permissions, GetUser } from '@n-decorators';
import { Permission } from '@n-constants/permission.type';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { TreatmentDoseService } from './treatment-dose.service';
import { CreateTreatmentDoseDto } from './dtos/create-treatment-dose.dto';
import { UpdateTreatmentDoseDto } from './dtos/update-treatment-dose.dto';
import { FilterTreatmentDoseDto } from './dtos/filter-treatment-dose.dto';
import { FilterVisitDateByProductActiveIngredientDto } from './dtos/filter-visit-date-by-product-active-ingredient';

@Controller('treatment-doses')
@ApiTags('Treatment Doses')
export class TreatmentDoseController {
  constructor(private readonly treatmentDoseService: TreatmentDoseService) { }

  @Get('visit-dates')
  @AuthClaims()
  getVisitDates(
  @GetUser() user: GetUserDto,
    @Query() query: FilterVisitDateByProductActiveIngredientDto,
  ) {
    return this.treatmentDoseService.findVisitDateWithTreatmentDose(
      user.platformId,
      query.customerId,
      query.productActiveIngredientId,
    );
  }

  @Post()
  @Permissions([Permission.CREATE_TREATMENT_DOSE])
  @AuthClaims()
  createOrder(
  @GetUser() user: GetUserDto,
    @Body() body: CreateTreatmentDoseDto,
  ) {
    return this.treatmentDoseService.create(user.platformId, body, {
      creatorId: user.id,
      creatorName: user.name,
      creatorPhone: user.phone,
      creatorTitleIds: user.titleIds,
    });
  }

  @Patch(':id/status')
  @Permissions([Permission.UPDATE_TREATMENT_DOSE])
  @AuthClaims()
  updateStatus(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.treatmentDoseService.complete(user.platformId, id, {
      creatorId: user.id,
      creatorName: user.name,
      creatorPhone: user.phone,
      creatorTitleIds: user.titleIds,
    });
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_TREATMENT_DOSE])
  @AuthClaims()
  updateTreatmentDose(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateTreatmentDoseDto,
  ) {
    return this.treatmentDoseService.update(user.platformId, id, body, {
      creatorId: user.id,
      creatorName: user.name,
      creatorPhone: user.phone,
      creatorTitleIds: user.titleIds,
    });
  }

  @Get(':id')
  @Permissions([Permission.GET_TREATMENT_DOSES])
  @AuthClaims()
  getTreatmentDose(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.treatmentDoseService.findTreatmentDose(
      user.platformId,
      id,
    );
  }

  @Get()
  @Permissions([Permission.GET_TREATMENT_DOSES])
  @AuthClaims()
  getTreatmentDoses(
  @GetUser() user: GetUserDto,
    @Query() { customerId, ...query }: FilterTreatmentDoseDto,
  ) {
    return this.treatmentDoseService.findTreatmentDoses(
      user.platformId,
      {
        customerIds: [customerId],
        ...query,
      },
    );
  }
}
