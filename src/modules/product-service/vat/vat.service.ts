import { Injectable } from '@nestjs/common';
import { ProductServiceVat } from '@prisma/client';
import { BaseException } from '@n-exceptions';
import { COMMON_CONSTANT, Errors } from '@n-constants';
import { CreateVatDto, UpdateVatDto } from './dtos';
import { VatRepository } from './vat.repository';

@Injectable()
export class VatService {
  constructor(private readonly vatRepository: VatRepository) {}

  async createVat(createVatDto: CreateVatDto, platformId: number): Promise<ProductServiceVat> {
    const newVatData = {
      ...createVatDto,
      platformId,
    };

    return this.vatRepository.create(newVatData);
  }

  getListVat(
    platformId: number,
    isActive?: boolean,
  ) {
    return this.vatRepository.findList(platformId, isActive);
  }

  async getListPaginatedVat(
    platformId: number,
    isActive?: boolean,
    page?: number,
    pageSize?: number,
    search?: string,
  ) {
    const limit = pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset =
      pageSize * (page - 1) || COMMON_CONSTANT.DEFAULT_PAGE_SIZE * (COMMON_CONSTANT.DEFAULT_PAGE - 1);

    const count = await this.vatRepository.count(
      platformId,
      search,
    );

    const items = await this.vatRepository.findList(
      platformId,
      isActive,
      limit,
      offset,
    );

    return {
      page: offset / limit + 1,
      pageSize: limit,
      totalPage: Math.ceil(count / limit),
      count,
      items,
    };
  }

  async getVatById(platformId:number, id: number): Promise<ProductServiceVat> {
    const vat = await this.vatRepository.findById(platformId, id);
    if (!vat) {
      throw new BaseException(Errors.PRODUCT.VAT_NOT_FOUND);
    }
    return vat;
  }

  async updateVat(platformId:number, id: number, updateVatDto: UpdateVatDto): Promise<ProductServiceVat> {
    const vat = await this.vatRepository.findById(platformId, id);
    if (!vat) {
      throw new BaseException(Errors.PRODUCT.VAT_NOT_FOUND);
    }

    const updateVatData = {
      ...updateVatDto,
    };

    const updatedVat = await this.vatRepository.update(
      platformId,
      id,
      updateVatData,
    );
    return updatedVat;
  }

  async getListVatByIds(platformId: number, ids: number[]) {
    return this.vatRepository.findByIds(platformId, ids);
  }
}
