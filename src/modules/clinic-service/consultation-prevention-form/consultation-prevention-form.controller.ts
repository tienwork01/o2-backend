import { Controller, Get, HttpStatus, Param, Query, Req, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { ConsultationPreventionFormService } from './consultation-prevention-form.service';
import { AuthClaims, GetUser } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { ConsultationPreventionFormFilter } from '@n-modules/clinic-service/consultation-prevention-form/dto/consultation-prevention-form-filter';
import { ConsultationPreventionFormListResponse } from './dto/consultation-prevention-form-list-response';
import { ConsultationPreventionFormByResultsFilter } from './dto/consultation-prevention-form-by-results-filter';

@Controller('consultation-prevention-form')
@ApiTags('Consultation Prevention Form')
export class ConsultationPreventionFormController {
  constructor(
    private readonly consultationPreventionFormService: ConsultationPreventionFormService,
  ) { }

  @Get()
  // @AuthClaims()
  async getForms(
    @Query() filter: ConsultationPreventionFormFilter,
    @Res() res: Response,
    @GetUser() user: GetUserDto
  ) {
    const { visitId, patientId } = filter;

    const pdfBuffer = await this.consultationPreventionFormService
      .getConsultationPreventionForms(Number(visitId), Number(patientId), user);

    if (!pdfBuffer) {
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

  @Get('list')
  @AuthClaims()
  async getFormList(
    @Query() filter: ConsultationPreventionFormFilter,
    @Req() req: Request,
    @GetUser() user: GetUserDto
  ): Promise<ConsultationPreventionFormListResponse[]> {
    const { visitId, patientId } = filter;
    const protocol = req.protocol;
    const host = req.get('host');
    const baseUrl = `${protocol}://${host}/api/v1`;

    return await this.consultationPreventionFormService.getConsultationPreventionFormList(
      Number(visitId),
      Number(patientId),
      baseUrl,
      user,
    );
  }

  @Get('by-results')
  @AuthClaims()
  async getFormsByResults(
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