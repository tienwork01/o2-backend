import { Errors, Permission } from '@n-constants';
import {
  AuthClaims, GetUser, Permissions,
} from '@n-decorators';
import { GetQRCodeCustomerDto, GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { SseHeader } from '@n-decorators/sse-decorator';
import { Response } from 'express';
import {
  Body,
  Controller, Get, Param, Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { GrpcMethod } from '@nestjs/microservices';
import { ApiTags } from '@nestjs/swagger';
import { FormType } from '@prisma/client';
import { CreateDefaultFormDto, FilterFormResponseDto, FilterLatestFormResponseDto } from './dto/filter-form-responses.dto';
import { FilterFormDto } from './dto/filter-forms.dto';
import { UpdateFieldResponsesDto } from './dto/update-field-response.dto';
import { FormResponseService } from './form-response.service';
import { SseConnectionService } from './sse-connection.service';

@Controller('form')
@ApiTags('Form')
export class FormResponseController {
  constructor(
    private readonly formResponseService: FormResponseService,
    private jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly sseConnectionService: SseConnectionService,
  ) { }

  @Get()
  @Permissions([Permission.GET_FORMS])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterFormDto,
  ) {
    return this.formResponseService.getListForms(user.platformId, filter);
  }

  @Get('form-response')
  @Permissions([Permission.GET_FORM_RESPONSES])
  @AuthClaims()
  async getListFormResponses(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterFormResponseDto,
  ) {
    return this.formResponseService.getListFormResponses(user, filter);
  }

  @Get('latest-form-response')
  @Permissions([Permission.GET_FORM_RESPONSES])
  @AuthClaims()
  async getLatestFormResponses(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterLatestFormResponseDto,
  ) {
    return this.formResponseService.findLatestFormResponse(user?.platformId, filter);
  }

  @Get('sse/pharmacist-form-update/:visitId')
  @SseHeader()
  subscribeToPharmacistFormUpdate(
  @Param('visitId') visitId: string,
    @Res() res: Response,
    @GetUser() user: GetUserDto,
  ) {
    const visitIdNumber = Number(visitId);
    if (isNaN(visitIdNumber) || visitIdNumber <= 0) {
      throw new BaseException(Errors.INVALID_INPUT);
    }

    // Add client connection to SSE service (connection cleanup is handled in the service)
    this.sseConnectionService.addConnection(visitIdNumber, res);

    // Return response to keep connection alive
    // Response interceptor will detect Express Response and skip serialization
    // return;
  }

  @Post('default-form-responses')
  @Permissions([Permission.CREATE_FORM_RESPONSE])
  @AuthClaims()
  async createDefaultFormResponses(
  @GetUser() user: GetUserDto,
    @Body() filter: CreateDefaultFormDto,
  ) {
    return this.formResponseService.createDefaultFormResponses(user, filter);
  }

  @Patch('field-response')
  @Permissions([Permission.UPDATE_FORM_RESPONSE])
  @AuthClaims()
  async updateFieldResponse(
  @GetUser() user: GetUserDto,
    @Body() body: UpdateFieldResponsesDto,
  ) {
    return this.formResponseService.updateFieldResponse(user, {
      ...body,
      isUpdateByPharmacist: true,
    });
  }

  @Post('qr-code/default-form-responses')
  async createDefaultFormResponsesByQRCode(
  @Query('token') token: string,
    @Body() body: CreateDefaultFormDto,
  ) {
    let data: GetQRCodeCustomerDto;

    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get('app.qrCodeTokenSecret'),
      });
      data = payload;
    } catch (err) {
      throw new BaseException(Errors.AUTH.INVALID_TOKEN);
    }

    return this.formResponseService.createDefaultFormResponses({
      id: data.customerId,
      platformId: data.platformId,
      name: '',
    }, body);
  }

  @Get('qr-code/form-response')
  async getListFormResponsesByQRCode(
  @Query('token') token: string,
    @Query() filter: FilterFormResponseDto,
  ) {
    let data: GetQRCodeCustomerDto;

    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get('app.qrCodeTokenSecret'),
      });
      data = payload;
    } catch (err) {
      throw new BaseException(Errors.AUTH.INVALID_TOKEN);
    }

    return this.formResponseService.getListFormResponses({
      id: data.customerId,
      platformId: data.platformId,
      phone: '',
      branchIds: [],
      name: '',
      avatarUrl: '',
      titleIds: [],
      roleIds: [],
    }, filter);
  }

  @Patch('qr-code/field-response')
  async updateFieldResponseByQRCode(
  @Query('token') token: string,
    @Body() body: UpdateFieldResponsesDto,
  ) {
    let data: GetQRCodeCustomerDto;

    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get('app.qrCodeTokenSecret'),
      });
      data = payload;
    } catch (err) {
      throw new BaseException(Errors.AUTH.INVALID_TOKEN);
    }

    return this.formResponseService.updateFieldResponse({
      id: data.customerId,
      platformId: data.platformId,
      name: 'token',
    }, body);
  }

  @GrpcMethod('FormServices', 'getListFormResponsesByReferenceCodes')
  async findCustomerGrpc(data: {
    platformId: number;
    referenceCodes: string[];
    formType: string;
  }) {
    const type = data.formType as FormType;
    const result = await this.formResponseService.getListFormResponsesByReferenceCodes(data.platformId, data.referenceCodes, type);
    return {
      formResponses: result.map((item) => ({
        ...item,
        fieldResponses: item.fieldResponses.map((fieldResponse) => ({
          ...fieldResponse,
          metadata: JSON.stringify(fieldResponse.metadata),
        })),
      })),
    };
  }

  @GrpcMethod('FormServices', 'getListFormResponses')
  async getListFormResponsesGrpc(data: {
    platformId: number;
    referenceCode?: string;
    formType?: string;
  }) {
    const filter: FilterFormResponseDto = {
      referenceCode: data.referenceCode,
      formType: data.formType as any,
    };

    const result = await this.formResponseService.getListFormResponses(
      { platformId: data.platformId } as GetUserDto,
      filter,
    );

    return {
      formResponses: result.map((item) => ({
        ...item,
        fieldResponses: item.fieldResponses.map((fieldResponse) => ({
          ...fieldResponse,
          metadata: JSON.stringify(fieldResponse.metadata),
        })),
      })),
    };
  }

  @GrpcMethod('FormServices', 'getListFieldResponsesByReferenceCodeAndName')
  async findFieldResponsesByReferenceCodeAndName(data: {
    platformId: number;
    referenceCodes: string[];
    fieldName: string;
  }) {
    const result = await this.formResponseService.getListFieldResponsesByReferenceCodeAndName(data.platformId, data.referenceCodes, data.fieldName);
    return {
      fieldResponses: result.map((item) => ({
        ...item,
        metadata: JSON.stringify(item.metadata),
      })),
    };
  }

  @GrpcMethod('FormServices', 'getLatestFormResponse')
  async getLatestFormResponse(data: {
    platformId: number;
    customerId: number;
    currentVisitId: number;
    formType: FormType;
  }) {
    const result = await this.formResponseService.findLatestFormResponse(data.platformId, {
      customerId: data.customerId,
      currentVisitId: data.currentVisitId,
      formType: data.formType,
    });

    return {
      formResponses: result?.map((item) => ({
        ...item,
        fieldResponses: item.fieldResponses?.map((fieldResponse) => ({
          ...fieldResponse,
          metadata: JSON.stringify(fieldResponse.metadata),
        })),
      })),
    };
  }

  @GrpcMethod('FormServices', 'getOrCreateFieldResponsesByReferenceCodeAndNames')
  async getOrCreateFieldResponsesByReferenceCodeAndNames(data: {
    platformId: number;
    referenceCode: string;
    fieldNames: string[];
    formType: FormType;
  }) {
    const result = await this.formResponseService.getOrCreateFieldResponsesByReferenceCodeAndNames(
      data.platformId,
      data.referenceCode,
      data.fieldNames,
      data.formType,
    );
    return {
      fieldResponses: result.map((item) => ({
        ...item,
        metadata: JSON.stringify(item.metadata),
      })),
    };
  }
}
