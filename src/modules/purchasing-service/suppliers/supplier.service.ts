import { Injectable } from '@nestjs/common';
import { COMMON_CONSTANT, Errors } from '@n-constants';
import { allRecordsCondition, makePaginationResponse } from '@n-utils';
import { Prisma } from '@prisma/client';
import { BaseException } from '@n-exceptions';
import { SupplierRepository } from './supplier.repository';
import { FilterSupplierParams } from './dtos/filter-supplier.dto';
import { CreateSupplierDto } from './dtos/create-supplier.dto';
import { UpdateSupplierDto } from './dtos/update-supplier.dto';

@Injectable()
export class SupplierService {
  constructor(
    private readonly supplierRepository: SupplierRepository,
  ) { }

  async getSuppliers(platformId: number, params: FilterSupplierParams) {
    const { page = COMMON_CONSTANT.DEFAULT_PAGE, pageSize = COMMON_CONSTANT.DEFAULT_PAGE_SIZE } = params;
    const data = await this.supplierRepository.getSuppliers(platformId, params);

    const count = await this.supplierRepository.countAll(
      platformId,
      params,
    );

    const paginationResponse = makePaginationResponse(data, page, pageSize, Number(count));

    return paginationResponse;
  }

  async export(platformId: number, params: FilterSupplierParams) {
    return this.supplierRepository.exportSuppliers(platformId, params);
  }

  async updateSupplier(platformId: number, id: number, data: Prisma.PurchasingServiceSupplierUpdateInput) {
    const supplier = await this.supplierRepository.findById(platformId, id, { where: { ...allRecordsCondition }, include: {} });
    if (!supplier) {
      throw new BaseException(Errors.PURCHASING.SUPPLIER.SUPPLIER_NOT_FOUND);
    }
    return this.supplierRepository.updateSupplier(platformId, id, data);
  }

  async getSupplierById(platformId: number, id: number) {
    const supplier = await this.supplierRepository.findById(platformId, id, {
      where: {
        ...allRecordsCondition,
      },
      include: { parent: true },
    });
    if (!supplier) {
      throw new BaseException(Errors.PURCHASING.SUPPLIER.SUPPLIER_NOT_FOUND);
    }
    return supplier;
  }

  async create(platformId: number, body: CreateSupplierDto) {
    const [uniqueSupplierByName, uniqueSupplierByCode, parentSupplier] = await Promise.all([
      this.supplierRepository.findByName(platformId, body.name),
      this.supplierRepository.findByCode(platformId, body.code),
      body.parentSupplierId ? this.supplierRepository.findById(platformId, body.parentSupplierId, { where: { ...allRecordsCondition }, include: {} }) : null,
    ]);

    if (uniqueSupplierByName) {
      throw new BaseException(Errors.PURCHASING.SUPPLIER.NAME_ALREADY_EXISTS);
    }

    if (uniqueSupplierByCode) {
      throw new BaseException(Errors.PURCHASING.SUPPLIER.CODE_ALREADY_EXISTS);
    }

    if (body.parentSupplierId && !parentSupplier) {
      throw new BaseException(Errors.PURCHASING.SUPPLIER.PARENT_SUPPLIER_NOT_FOUND);
    }

    const supplier = await this.supplierRepository.create({
      ...body,
      platformId,
    });

    return supplier;
  }

  async update(id: number, platformId: number, body: UpdateSupplierDto) {
    const [existedSupplier, existedName, existedCode, parentSupplier] = await Promise.all([
      this.supplierRepository.findById(platformId, id, { where: { ...allRecordsCondition }, include: {} }),
      body.name ? this.supplierRepository.findByName(platformId, body.name) : null,
      body.code ? this.supplierRepository.findByCode(platformId, body.code) : null,
      body.parentSupplierId ? this.supplierRepository.findById(platformId, body.parentSupplierId, { where: { ...allRecordsCondition }, include: {} }) : null,
    ]);

    if (!existedSupplier) {
      throw new BaseException(Errors.PURCHASING.SUPPLIER.PARENT_SUPPLIER_NOT_FOUND);
    }

    if (existedName && existedName.id !== id) {
      throw new BaseException(Errors.PURCHASING.SUPPLIER.NAME_ALREADY_EXISTS);
    }

    if (existedCode && existedCode.id !== id) {
      throw new BaseException(Errors.PURCHASING.SUPPLIER.CODE_ALREADY_EXISTS);
    }

    if (body.parentSupplierId === existedSupplier.id) {
      throw new BaseException(Errors.PURCHASING.SUPPLIER.PARENT_SUPPLIER_IS_SELF);
    }

    if (body.parentSupplierId && !parentSupplier) {
      throw new BaseException(Errors.PURCHASING.SUPPLIER.PARENT_SUPPLIER_NOT_FOUND);
    }

    const supplier = await this.supplierRepository.update(id, body);

    return supplier;
  }
}
