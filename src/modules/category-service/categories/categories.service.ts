import { COMMON_CONSTANT, Errors } from '@n-constants';
import { InjectTokens } from '@n-constants/inject-token.constant';
import { redisTopics } from '@n-constants/redis-topic.constant';
import { BaseException } from '@n-exceptions';
import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { AuthServiceCategory, CategoryType, Prisma } from '@prisma/client';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { CategoriesRepository } from './categories.repository';
import {
  CreateCateDto,
  FilterCateDto,
  SearchCateDto,
  UpdateCateParams,
} from './dto';
import { UpdateDefaultCateDto } from './dto/update-default-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    private readonly categoriesRepository: CategoriesRepository,
    private readonly httpService: HttpService,
    @Inject(InjectTokens.CATEGORY_SERVICE) private readonly client: ClientProxy,
  ) { }

  private async geocodeAddress(address: string): Promise<{ latitude: number, longitude: number } | null> {
    const response = await firstValueFrom(
      this.httpService.get(
        process.env.TRUEWAY_GEOCODING_ENDPOINT,
        {
          params: {
            address,
            language: 'en',
          },
          headers: {
            'x-rapidapi-host': process.env.TRUEWAY_GEOCODING_HOST,
            'x-rapidapi-key': process.env.TRUEWAY_GEOCODING_API_KEY,
          },
        },
      ),
    );

    if (response?.data?.results?.length > 0) {
      return {
        latitude: response.data.results[0]?.location?.lat,
        longitude: response.data.results[0]?.location?.lng,
      };
    }
    return null;
  }

  async createCategory(createCategoryDto: CreateCateDto, platformId: number): Promise<AuthServiceCategory> {
    const { productServiceTitleIds, ...restCreateDto } = createCategoryDto;

    const newCategoryData = {
      ...restCreateDto,
      platformId,
    } as Prisma.CateServiceCategoryCreateInput;

    // check category name is exist
    let category;
    if (
      createCategoryDto.categoryType !== CategoryType.stock_zone &&
      createCategoryDto.categoryType !== CategoryType.complaint_group_topic &&
      createCategoryDto.categoryType !== CategoryType.complaint_topic
    ) {
      category = await this.categoriesRepository.findByName(
        platformId,
        createCategoryDto.name,
        createCategoryDto.categoryType,
      );
    } else if (createCategoryDto.categoryType === CategoryType.complaint_group_topic) {
      category = await this.categoriesRepository.findComplaintGroupTopicByNameAndComplaintTitle(
        platformId,
        createCategoryDto.name,
        createCategoryDto.metadata.complaintTitleId,
      );
    } else if (createCategoryDto.categoryType === CategoryType.complaint_topic) {
      category = await this.categoriesRepository.findComplaintTopicByNameAndComplaintGroupTopic(
        platformId,
        createCategoryDto.name,
        createCategoryDto.metadata.complaintGroupTopicId,
      );
    } else {
      category = await this.categoriesRepository.findStockZoneByNameAndWarehouse(
        platformId,
        createCategoryDto.name,
        createCategoryDto.metadata.warehouseId,
      );
    }

    if (category) {
      throw new BaseException(Errors.CATEGORY.NAME_EXIST);
    }

    if (createCategoryDto.categoryType === CategoryType.branch && createCategoryDto.address) {
      const location = await this.geocodeAddress(createCategoryDto.address);
      if (location) {
        newCategoryData.metadata = {
          ...(newCategoryData.metadata as object),
          latitude: location.latitude,
          longitude: location.longitude,
        };
      }
    }

    const createdCategory = await this.categoriesRepository.createCategory(newCategoryData);

    if (createCategoryDto.categoryType === CategoryType.product_service && !!productServiceTitleIds) {
      await this.categoriesRepository.createProductServiceTitles(
        platformId,
        createdCategory.id,
        productServiceTitleIds,
      );
    }

    this.client.emit<string>(redisTopics.UPSERT_CATEGORY, {
      id: createdCategory.id,
      platformId,
      name: createdCategory.name,
      description: createdCategory.description,
      categoryType: createdCategory.categoryType,
      isActive: createdCategory.isActive,
      address: createdCategory.address,
      color: createdCategory.color,
      metadata: createdCategory.metadata as object,
      isDefault: createdCategory.isDefault,
    });

    return createdCategory;
  }

  async getListCategory(
    platformId: number,
    filter: FilterCateDto,
    page?: number,
    pageSize?: number,
    search?: SearchCateDto,
  ) {
    const limit = pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset =
      pageSize * (page - 1) || COMMON_CONSTANT.DEFAULT_PAGE_SIZE * (COMMON_CONSTANT.DEFAULT_PAGE - 1);

    const params = {
      platformId, ...filter, limit, offset, ...search,
    };

    const count = await this.categoriesRepository.countCategory(params);

    const items = await this.categoriesRepository.findListCategory(params);

    return {
      page: offset / limit + 1,
      pageSize: limit,
      totalPage: Math.ceil(count / limit),
      count,
      items,
    };
  }

  async getCategoryById(platformId: number, id: number): Promise<AuthServiceCategory> {
    const category = await this.categoriesRepository.findById(platformId, id);

    if (!category) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }

    return category;
  }

  async updateCategory(platformId: number, id: number, updateCategoryDto: UpdateCateParams): Promise<AuthServiceCategory> {
    const category = await this.categoriesRepository.findById(platformId, id);
    if (!category) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }

    // Merge metadata fields
    const { productServiceTitleIds, ...restUpdateDto } = updateCategoryDto;

    if (restUpdateDto.metadata && typeof restUpdateDto.metadata === 'object') {
      restUpdateDto.metadata = {
        ...((category.metadata ?? {}) as object),
        ...restUpdateDto.metadata,
      };
    }

    const updateCategoryData = {
      ...restUpdateDto,
    } as Prisma.CateServiceCategoryUpdateInput;

    // check category name is exist
    if (updateCategoryDto.name) {
      let categoryExist;
      if (
        category.categoryType !== CategoryType.stock_zone &&
        category.categoryType !== CategoryType.complaint_group_topic &&
        category.categoryType !== CategoryType.complaint_topic
      ) {
        categoryExist = await this.categoriesRepository.findByName(
          platformId,
          updateCategoryDto.name,
          category.categoryType,
        );
      } else if (category.categoryType === CategoryType.complaint_group_topic) {
        categoryExist = await this.categoriesRepository.findComplaintGroupTopicByNameAndComplaintTitle(
          platformId,
          updateCategoryDto.name,
          updateCategoryDto.metadata.complaintTitleId,
        );
      } else if (category.categoryType === CategoryType.complaint_topic) {
        categoryExist = await this.categoriesRepository.findComplaintTopicByNameAndComplaintGroupTopic(
          platformId,
          updateCategoryDto.name,
          updateCategoryDto.metadata.complaintGroupTopicId,
        );
      } else {
        categoryExist = await this.categoriesRepository.findStockZoneByNameAndWarehouse(
          platformId,
          updateCategoryDto.name,
          updateCategoryDto.metadata.warehouseId,
        );
      }

      // If the category exists and is not the same id as the updated category
      if (categoryExist && categoryExist.id !== id) {
        throw new BaseException(Errors.CATEGORY.NAME_EXIST);
      }
    }

    const updatedCategory = await this.categoriesRepository.updateCategory(
      platformId,
      id,
      updateCategoryData,
    );

    if (category.categoryType === CategoryType.stock_zone) {
      const oldMetadata = category.metadata as { warehouseId: number, isSaleArea: boolean };
      const newMetadata = updatedCategory.metadata as { warehouseId: number, isSaleArea: boolean };

      if (oldMetadata.isSaleArea !== newMetadata.isSaleArea) {
        await this.categoriesRepository.updateAvailableQuantity(platformId, newMetadata.warehouseId);
      }
    }

    if (
      updatedCategory.categoryType === CategoryType.branch &&
      updatedCategory.address &&
      updatedCategory.address !== category.address
    ) {
      const location = await this.geocodeAddress(updatedCategory.address);

      if (location) {
        updatedCategory.metadata = {
          ...(updatedCategory.metadata as object),
          latitude: location.latitude,
          longitude: location.longitude,
        };
      }
    }

    if (
      updatedCategory.categoryType === CategoryType.product_service &&
      !!productServiceTitleIds
    ) {
      await this.categoriesRepository.updateProductServiceTitles(
        platformId,
        updatedCategory.id,
        productServiceTitleIds,
      );
    }

    this.client.emit<string>(redisTopics.UPSERT_CATEGORY, {
      id: updatedCategory.id,
      platformId: 1,
      name: updatedCategory.name,
      description: updatedCategory.description,
      categoryType: updatedCategory.categoryType,
      isActive: updatedCategory.isActive,
      address: updatedCategory.address,
      color: updatedCategory.color,
      metadata: updatedCategory.metadata as object,
      isDefault: updatedCategory.isDefault,
    });

    return updatedCategory;
  }

  getCategories(platformId: number, filter: FilterCateDto) {
    return this.categoriesRepository.getCategories({
      platformId,
      ...filter,
    });
  }

  async updateDefault(platformId: number, updateDefaultDto: UpdateDefaultCateDto) {
    const { id, categoryType } = updateDefaultDto;

    const category = await this.categoriesRepository.findByIdWithType(platformId, id, categoryType);
    if (!category) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }

    const updatedCategory = await this.categoriesRepository.updateDefault(platformId, id, categoryType);

    this.client.emit<string>(redisTopics.UPSERT_CATEGORY, {
      id: updatedCategory.id,
      platformId,
      name: updatedCategory.name,
      description: updatedCategory.description,
      categoryType: updatedCategory.categoryType,
      isActive: updatedCategory.isActive,
      address: updatedCategory.address,
      color: updatedCategory.color,
      metadata: updatedCategory.metadata as object,
      isDefault: updatedCategory.isDefault,
    });

    return updatedCategory;
  }

  async updateStudent(platformId: number, id: number) {
    const category = await this.categoriesRepository.findById(platformId, id);
    if (!category) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }

    const updatedCategory = await this.categoriesRepository.updateStudent(platformId, id);

    return updatedCategory;
  }
}
