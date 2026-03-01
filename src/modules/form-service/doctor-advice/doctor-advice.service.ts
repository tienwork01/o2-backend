import { Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { makePaginationResponse } from '@n-utils';
import { Injectable } from '@nestjs/common';
import { GetUserDto } from '@n-dtos';
import { DoctorAdviceRepository } from './doctor-advice.repository';
import { CreateDoctorAdviceDto } from './dto/create-doctor-advice.dto';
import { FilterDoctorAdviceParams } from './dto/filter-doctor-advice.dto';
import { UpdateDoctorAdviceDto } from './dto/update-doctor-advice.dto';

@Injectable()
export class DoctorAdviceService {
  constructor(private readonly doctorAdviceRepository: DoctorAdviceRepository) { }

  async findAll(platformId: number, creatorId: number, filter: FilterDoctorAdviceParams) {
    const { page, pageSize } = filter;
    const data = await this.doctorAdviceRepository.findAll(
      platformId,
      creatorId,
      filter,
    );

    const count = await this.doctorAdviceRepository.count(
      platformId,
      creatorId,
    );
    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async getById(platformId: number, id: number) {
    return this.doctorAdviceRepository.getById(platformId, id);
  }

  async create(user: GetUserDto, data: CreateDoctorAdviceDto) {
    const { platformId, id: creatorId, name: creatorName } = user;

    data.advice = data.advice.trim();

    const existDoctorAdvice = await this.doctorAdviceRepository.getByAdvice(platformId, creatorId, data.advice);

    if (existDoctorAdvice) throw new BaseException(Errors.FORM.DOCTOR_ADVICE_EXISTED);

    return this.doctorAdviceRepository.create({
      ...data, platformId, creatorId, creatorName,
    });
  }

  async update(user: GetUserDto, id: number, data: UpdateDoctorAdviceDto) {
    const { platformId, id: creatorId } = user;
    const existDoctorAdvice = await this.doctorAdviceRepository.getById(platformId, id);
    if (!existDoctorAdvice) throw new BaseException(Errors.FORM.DOCTOR_ADVICE_NOT_FOUND);

    if (existDoctorAdvice.creatorId !== creatorId) throw new BaseException(Errors.FORM.NOT_PERMIT_TO_UPDATE_DOCTOR_ADVICE);

    const checkByAdvice = await this.doctorAdviceRepository.getByAdvice(
      platformId,
      creatorId,
      data.advice?.trim() ?? existDoctorAdvice.advice,
    );

    if (checkByAdvice && checkByAdvice?.id !== id) {
      throw new BaseException(Errors.FORM.DOCTOR_ADVICE_EXISTED);
    }

    return this.doctorAdviceRepository.update(platformId, id, data);
  }
}
