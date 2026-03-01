import { AuthMobileToken, GetUser } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import {
  Controller, Get, Param, Query, Req, Res, HttpStatus,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { ImageType } from '@n-database/kysely/enums';
import { FilterMobileVisitsDto } from './dto/filter-mobile-visits.dto';
import { MobileClinicService } from './mobile-clinic.service';
import { VisitService } from '../visits/visit.service';
import { ConsultationPreventionFormService } from '../consultation-prevention-form/consultation-prevention-form.service';
import { ConsultationPreventionFormMobileFilter } from '../consultation-prevention-form/dto/consultation-prevention-form-mobile-filter';
import { ConsultationPreventionFormByResultsFilter } from '../consultation-prevention-form/dto/consultation-prevention-form-by-results-filter';
import { ConsultationPreventionFormListMobileResponse } from '../consultation-prevention-form/dto/consultation-prevention-form-list-mobile-response';

@Controller('mobile-clinic')
@ApiTags('Mobile Customers')
export class MobileClinicController {
  constructor(
    private readonly mobileClinicService: MobileClinicService,
    private readonly visitService: VisitService,
    private readonly consultationPreventionFormService: ConsultationPreventionFormService,
  ) { }

  @Get('max-re-examination-date')
  @AuthMobileToken()
  getMaxReExaminationDate(
    @GetUser() user: GetUserDto,
  ) {
    return this.mobileClinicService.getMaxReExaminationDate(user.platformId, user.id);
  }

  @Get('visits')
  @AuthMobileToken()
  getListVisitsWithStaffAssignments(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterMobileVisitsDto,
  ) {
    const { platformId, id: customerId } = user;
    return this.mobileClinicService.getListVisitsWithStaffAssignmentsByCustomerId(platformId, customerId, filter);
  }

  @Get('visits/:visitId')
  @AuthMobileToken()
  getVisitById(
    @GetUser() user: GetUserDto,
    @Param('visitId') visitId: number,
  ) {
    const { platformId } = user;
    return this.mobileClinicService.getVisitById(platformId, visitId);
  }

  @Get('medical-record-info/:visitId')
  @AuthMobileToken()
  getMedicalRecordInfoByVisitId(
    @GetUser() user: GetUserDto,
    @Param('visitId') visitId: number,
  ) {
    const { platformId } = user;
    return this.mobileClinicService.getMedicalRecordInfoByVisitId(platformId, visitId);
  }

  @Get('prescription/:visitId')
  @AuthMobileToken()
  getPrescriptionByVisitId(
    @GetUser() user: GetUserDto,
    @Param('visitId') visitId: number,
  ) {
    const { platformId } = user;
    return this.mobileClinicService.getPrescriptionByVisitId(platformId, visitId);
  }

  @Get('visit-with-waiting-count')
  @AuthMobileToken()
  getVisitWithWaitingCount(
    @GetUser() user: GetUserDto,
  ) {
    const { platformId, id: customerId } = user;
    return this.mobileClinicService.getVisitWithWaitingCount(platformId, customerId);
  }

  @Get('visit/:visitId/images')
  @AuthMobileToken()
  getImagesByVisitId(
    @GetUser() user: GetUserDto,
    @Param('visitId') visitId: number,
    @Query('type') type?: ImageType,
  ) {
    const { platformId } = user;
    return this.visitService.getImageByVisitedId(platformId, visitId, type);
  }

  @Get('consultation-prevention-form/list')
  @AuthMobileToken()
  async getConsultationPreventionFormList(
    @Query() filter: ConsultationPreventionFormMobileFilter,
    @Req() req: Request,
    @GetUser() user: GetUserDto,
  ): Promise<ConsultationPreventionFormListMobileResponse[]> {
    const { visitId } = filter;
    const patientId = user.id;
    const protocol = req.protocol;
    const host = req.get('host');
    const baseUrl = `${protocol}://${host}/api/v1/mobile-clinic`;

    return this.consultationPreventionFormService.getConsultationPreventionFormListMobile(
      Number(visitId),
      Number(patientId),
      baseUrl,
      user,
    );
  }

  @Get('consultation-prevention-form/by-results')
  @AuthMobileToken()
  async getConsultationPreventionFormByResults(
    @Query() filter: ConsultationPreventionFormByResultsFilter,
    @Res() res: Response,
  ) {
    const { results } = filter;

    const pdfBuffer = await this.consultationPreventionFormService
      .getConsultationPreventionFormsByResults(results);

    if (!pdfBuffer || pdfBuffer.length === 0) {
      return res.status(HttpStatus.NOT_FOUND).json({
        message: 'Không tìm thấy phiếu tư vấn phòng ngừa',
      });
    }

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename="PhieuTuVanPhongNgua.pdf"',
      'Content-Length': pdfBuffer.length,
    });

    res.end(pdfBuffer);
  }
}
