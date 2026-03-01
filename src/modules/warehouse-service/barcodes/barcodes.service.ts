import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { makePaginationResponse } from '@n-utils';
import { ProductRepository } from '@n-modules/product-service/products/products.repository';
import { BarcodesRepository } from './barcodes.repository';
import { CreateBarcodeParams } from './dtos/create-barcode.dto';
import { UpdateBarcodeParams } from './dtos/update-barcode.dto';
import { CategoriesRepository } from '../categories/categories.repository';
import { FilterBarcodeParams } from './dtos/filter-barcode.dto';

@Injectable()
export class BarcodesService {
  constructor(
    private readonly barcodesRepository: BarcodesRepository,
    private readonly categoriesRepository: CategoriesRepository,
    private readonly productRepository: ProductRepository,
  ) { }

  async findAll(platformId: number, filter: FilterBarcodeParams) {
    const data = await this.barcodesRepository.findAll(
      platformId,
      filter,
    );

    const { count } = await this.barcodesRepository.count(
      platformId,
      filter,
    );

    return makePaginationResponse(data, filter.page, filter.pageSize, Number(count));
  }

  async export(platformId: number, filter: FilterBarcodeParams) {
    return this.barcodesRepository.export(
      platformId,
      filter,
    );
  }

  async findOneById(platformId: number, id: number) {
    return this.barcodesRepository.findOneById(platformId, id);
  }

  async createBarCode(platformId: number, data: CreateBarcodeParams) {
    const {
      sku, lotNumber, uomId, barcode,
    } = data;

    // Change request CLN-5896
    // const combinedString = `${sku}${lotNumber}${expDate.toDateString()}`;
    // const hash = crypto.createHash('sha256').update(combinedString).digest('hex');
    // const barcode = hash.slice(0, 16).toUpperCase();

    const barcodeExistence = await this.barcodesRepository.checkUnique(platformId, barcode);

    if (barcodeExistence) {
      throw new BaseException(Errors.WAREHOUSE.BARCODE_EXISTED);
    }

    // TODO: CHECK PRODUCT

    const isUomExistence = await this.categoriesRepository.checkCategoriesExistence([uomId], platformId, 'unit_of_measurement');

    if (!isUomExistence) {
      throw new BaseException(Errors.WAREHOUSE.CATEGORY_NOT_FOUND);
    }

    const createData = {
      ...data,
      platformId,
      sku,
      lotNumber,
      barcode,
    };

    return this.barcodesRepository.create(createData);
  }

  async updateBarCode(platformId: number, id: number, data: UpdateBarcodeParams) {
    const barcode = await this.barcodesRepository.findOneById(platformId, id);

    if (!barcode) {
      throw new BaseException(Errors.WAREHOUSE.BARCODE_NOT_FOUND);
    }

    return this.barcodesRepository.update(platformId, id, data);
  }

  async searchByBarcode(platformId: number, barcode: string, warehouseId?: number, stockZoneId?: number) {
    return this.barcodesRepository.searchByBarcode(platformId, barcode, warehouseId, stockZoneId);
  }
}
