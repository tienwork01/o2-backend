import {
  Body,
  Controller, Get, Patch,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FormResponseService } from './form-response.service';
import { UpdateClinicFieldResponseDto } from './dto/update-field-response.dto';
import { FilterFormResponseDto } from './dto/filter-form-responses.dto';
import { FilterFormDto } from './dto/filter-forms.dto';

@Controller('clinic-form')
@ApiTags('Clinic Form')
export class FormResponseController {
  constructor(
    private readonly formResponseService: FormResponseService,
  ) { }

  @Get()
  findAll(
  @Query() filter: FilterFormDto,
  ) {
    const PLATFORM_ID = 1;
    return this.formResponseService.getListForms(PLATFORM_ID, filter);
  }

  @Get('current-form-response')
  async getListFormResponses(
  @Query() filter: FilterFormResponseDto,
  ) {
    const PLATFORM_ID = 1;
    return this.formResponseService.getCurrentFormResponse(PLATFORM_ID, filter);
  }

  @Patch('field-response')
  async updateFieldResponse(
  @Body() body: UpdateClinicFieldResponseDto,
  ) {
    const PLATFORM_ID = 1;
    if (body.referenceCode) return this.formResponseService.updateFieldResponse(PLATFORM_ID, body);
    if (body.customerId) return this.formResponseService.updateFieldResponseByCustomerId(PLATFORM_ID, body);
    return null;
  }
}
