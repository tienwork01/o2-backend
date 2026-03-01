import { COMMON_CONSTANT, Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { makePaginationResponse } from '@n-utils';
import { Inject, Injectable } from '@nestjs/common';
import { DiseasesRepository } from './diseases.repository';
import { CreateDiseasesParams } from './dtos/create-diseases.dto';
import { FilterDiseasesDto } from './dtos/filter-diseases.dto';
import { UpdateDiseasesDto } from './dtos/update-diseases.dto';
import { ClientGrpc } from '@nestjs/microservices';
import { UpdateListDiseaseRequest } from '@n-protos/gen/src/protos/form-services_pb';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class DiseasesService {
  private formGrpcClient;

  constructor(
    private readonly diseasesRepository: DiseasesRepository,
    @Inject('FORM_GRPC_SERVICE') private readonly formGrpc: ClientGrpc,
  ) {
    this.formGrpcClient = this.formGrpc.getService('FormServices');
  }

  async findAll(platformId: number, filter: FilterDiseasesDto) {
    const pageSize = filter.pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const page = filter.page || COMMON_CONSTANT.DEFAULT_PAGE;
    filter.page = page;
    filter.pageSize = pageSize;

    const data = await this.diseasesRepository.findAll(platformId, filter);
    const { count } = await this.diseasesRepository.count(platformId, filter);

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async create(platformId: number, data: CreateDiseasesParams) {
    return this.diseasesRepository.create({
      ...data,
      platformId,
    });
  }

  async createMany(platformId: number, data: CreateDiseasesParams[]): Promise<{ successData: CreateDiseasesParams[], errorData: CreateDiseasesParams[] }> {
    const successData = [];
    const errorData = [];

    // eslint-disable-next-line no-restricted-syntax
    for await (const item of data) {
      try {
        if (!item.diseaseNameVi) {
          throw new BaseException(Errors.INTEGRATION.DISEASES.DISEASE_NAME_REQUIRED);
        }
        if (!item.diseaseCode) {
          throw new BaseException(Errors.INTEGRATION.DISEASES.DISEASE_CODE_REQUIRED);
        }

        const createdDisease = await this.create(platformId, {
          diseaseCode: item.diseaseCode,
          diseaseCodePlain: item.diseaseCodePlain,
          diseaseNameEn: item.diseaseNameEn,
          diseaseNameVi: item.diseaseNameVi,
          typeNameEn: item.typeNameEn,
          typeNameVi: item.typeNameVi,
          chapterCode: item.chapterCode,
          chapterNameEn: item.chapterNameEn,
          chapterNameVi: item.chapterNameVi,
          mainGroupCode: item.mainGroupCode,
          mainGroupNameEn: item.mainGroupNameEn,
          mainGroupNameVi: item.mainGroupNameVi,
          subGroup1Code: item.subGroup1Code,
          subGroup1NameEn: item.subGroup1NameEn,
          subGroup1NameVi: item.subGroup1NameVi,
          subGroup2Code: item.subGroup2Code,
          subGroup2NameEn: item.subGroup2NameEn,
          subGroup2NameVi: item.subGroup2NameVi,
          typeCode: item.typeCode,
          diagnosis: `${item.diseaseNameVi} (${item.diseaseCode})`,
        });
        successData.push(createdDisease);
      } catch (error) {
        errorData.push({
          ...item,
          errorMessage: error?.response?.message,
        });
      }
    }

    return { successData, errorData };
  }

  async update(platformId: number, id: number, data: UpdateDiseasesDto) {
    const diseaseExists = await this.diseasesRepository.findOneById(platformId, id);
    if (!diseaseExists) {
      throw new BaseException(Errors.INTEGRATION.DISEASES.DISEASE_NOT_FOUND);
    }

    const result = await this.diseasesRepository.update(id, data);
    await this.syncListDiseases(platformId);

    return result;
  }

  async syncListDiseases(platformId: number) {
    const list = await this.diseasesRepository.getActiveDisease(platformId);
    const options = list.map((l) => l.diagnosis + '.');

    if (options.length > 0) {
      await firstValueFrom(this.formGrpcClient.updateListDisease(new UpdateListDiseaseRequest({
        platformId,
        options,
      })));
    }
  }
}
