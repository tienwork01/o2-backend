import { Injectable } from '@nestjs/common';
import { COMMON_CONSTANT, Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { generateCode, makePaginationResponse } from '@n-utils';
import {
  normalizeTemplateText, extractKeysFromText, extractAtKeys, convertAtKeysToMentionTags,
} from '@n-utils/template-text.util';
import { NotificationChannel } from '@prisma/client';
import { NotificationTemplateRepository } from './notification-template.repository';
import { FilterNotificationTemplateDto } from './dto/filter-notification-template.dto';
import { FilterTemplateParamDto } from './dto/filter-template-param.dto';
import { CreateNotificationTemplateDto } from './dto/create-notification-template.dto';
import { UpdateNotificationTemplateDto } from './dto/update-notification-template.dto';

@Injectable()
export class NotificationTemplateService {
  constructor(
    private readonly notificationTemplateRepository: NotificationTemplateRepository,
  ) { }

  async getListTemplates(platformId: number, filter: FilterNotificationTemplateDto) {
    const {
      page,
      pageSize,
      isActive,
      channel,
      search,
      creatorIds,
      fromCreatedAt,
      toCreatedAt,
    } = filter;
    const p = page ?? COMMON_CONSTANT.DEFAULT_PAGE;
    const ps = pageSize ?? COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset = ps * (p - 1);
    const limit = ps;

    const total = await this.notificationTemplateRepository.count(
      platformId,
      isActive,
      channel,
      search,
      creatorIds,
      fromCreatedAt,
      toCreatedAt,
    );

    const data = await this.notificationTemplateRepository.findAll(
      platformId,
      offset,
      limit,
      isActive,
      channel,
      search,
      creatorIds,
      fromCreatedAt,
      toCreatedAt,
    );

    return makePaginationResponse(data, p, ps, total);
  }

  async getTemplate(platformId: number, id: number) {
    const template = await this.notificationTemplateRepository.findOneTemplate(platformId, id);

    if (!template) {
      throw new BaseException(Errors.NOTIFICATION.NOTIFICATION_TEMPLATE_NOT_FOUND);
    }

    return template;
  }

  async getTemplateParams(platformId: number, filter: FilterTemplateParamDto) {
    const {
      page,
      pageSize,
      isActive,
      search,
      templateId,
    } = filter;
    const p = page ?? COMMON_CONSTANT.DEFAULT_PAGE;
    const ps = pageSize ?? COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset = ps * (p - 1);
    const limit = ps;

    const total = await this.notificationTemplateRepository.countTemplateParams(
      platformId,
      isActive,
      search,
      templateId,
    );

    const data = await this.notificationTemplateRepository.getTemplateParams(
      platformId,
      offset,
      limit,
      isActive,
      search,
      templateId,
    );

    return makePaginationResponse(data, p, ps, total);
  }

  async getParamSuggestions(platformId: number, filter: FilterTemplateParamDto) {
    const {
      page,
      pageSize,
      isActive,
      search,
    } = filter;
    const p = page ?? COMMON_CONSTANT.DEFAULT_PAGE;
    const ps = pageSize ?? COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset = ps * (p - 1);
    const limit = ps;

    // Get all params from all templates (for suggestions)
    // We need to get all to group by externalKey, then paginate
    const allData = await this.notificationTemplateRepository.getTemplateParams(
      platformId,
      undefined, // no offset
      undefined, // no limit
      isActive,
      search,
    );

    // Group by externalKey and return unique suggestions
    const uniqueParams = new Map<string, typeof allData[0]>();
    allData.forEach((param) => {
      if (!uniqueParams.has(param.externalKey)) {
        uniqueParams.set(param.externalKey, param);
      }
    });

    const uniqueParamsArray = Array.from(uniqueParams.values());
    const total = uniqueParamsArray.length;

    // Paginate after grouping
    const paginatedData = uniqueParamsArray.slice(offset, offset + limit);

    return makePaginationResponse(paginatedData, p, ps, total);
  }

  async createTemplate(
    platformId: number,
    creatorId: number,
    creatorName: string,
    data: CreateNotificationTemplateDto,
  ) {
    // Validate
    if (data.channel === NotificationChannel.ZALO && !data.zaloOaId) {
      throw new BaseException(Errors.NOTIFICATION.ZALO_NOT_CONFIGURED);
    }
    if (data.channel === NotificationChannel.EMAIL && (!data.subject || !data.subject.trim())) {
      throw new BaseException(Errors.NOTIFICATION.EMAIL_SUBJECT_REQUIRED);
    }

    // Extract @keys from original message before processing
    // BE will auto-extract all params from message, FE doesn't need to send params
    const atKeys = extractAtKeys(data.message);

    // Build initial params map (empty by default, BE will auto-populate from message)
    const paramsMap = new Map<string, { internalKey: string; externalKey: string }>();

    // Convert @keys to mention tags if they don't exist in params
    const existingKeysSet = new Set(paramsMap.keys());
    let processedMessage = data.message;
    if (data.message && atKeys.length > 0) {
      processedMessage = convertAtKeysToMentionTags(data.message, existingKeysSet);

      // Add new keys from @keys that don't exist in params
      atKeys.forEach((key) => {
        if (!paramsMap.has(key)) {
          paramsMap.set(key, {
            internalKey: key,
            externalKey: `{{${key}}}`,
          });
        }
      });
    }

    // Normalize text fields (this will convert remaining @keys to {{key}})
    const normalizedSubject = normalizeTemplateText(data.subject);
    const normalizedTitle = normalizeTemplateText(data.title);
    const normalizedMessage = normalizeTemplateText(processedMessage);

    // Extract keys from normalized texts (including {{key}} from mention tags)
    const keys = extractKeysFromText(normalizedMessage, normalizedSubject, normalizedTitle);

    // Add keys from normalized texts to paramsMap if not already present
    keys.forEach((key) => {
      if (!paramsMap.has(key)) {
        paramsMap.set(key, {
          internalKey: key,
          externalKey: `{{${key}}}`,
        });
      }
    });

    const params = Array.from(paramsMap.values());

    // Generate code
    const code = generateCode('NT');

    // Build metadata object from subject, title, image urls
    const metadata: any = {};
    if (normalizedSubject) metadata.subject = normalizedSubject;
    if (normalizedTitle) metadata.title = normalizedTitle;
    if (data.imageUrl) metadata.imageUrl = data.imageUrl;
    if (data.imageLightUrl) metadata.imageLightUrl = data.imageLightUrl;
    if (data.imageDarkUrl) metadata.imageDarkUrl = data.imageDarkUrl;

    return this.notificationTemplateRepository.createTemplateWithParams(
      platformId,
      creatorId,
      creatorName,
      {
        code,
        name: data.name,
        channel: data.channel,
        message: normalizedMessage,
        zaloOaId: data.zaloOaId,
        metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
        params,
      },
    );
  }

  async updateTemplate(platformId: number, id: number, data: UpdateNotificationTemplateDto) {
    const existedTemplate = await this.notificationTemplateRepository.findOneTemplate(platformId, id);

    if (!existedTemplate) {
      throw new BaseException(Errors.NOTIFICATION.NOTIFICATION_TEMPLATE_NOT_FOUND);
    }

    // Merge fields: new value or existing value
    const mergedChannel = data.channel ?? existedTemplate.channel;
    const mergedZaloOaId = data.zaloOaId ?? existedTemplate.zaloOaId;
    const mergedMessage = data.message ?? existedTemplate.message;

    // Get existing metadata or create new
    const existingMetadata = ((existedTemplate as any).metadata as any) || {};
    const mergedSubject = data.subject ?? existingMetadata?.subject;
    const mergedTitle = data.title ?? existingMetadata?.title;
    // For image fields: allow FE to explicitly clear by sending null
    const mergedImageUrl = data.imageUrl !== undefined ? data.imageUrl : existingMetadata?.imageUrl;
    const mergedImageLightUrl = data.imageLightUrl !== undefined
      ? data.imageLightUrl
      : existingMetadata?.imageLightUrl;
    const mergedImageDarkUrl = data.imageDarkUrl !== undefined
      ? data.imageDarkUrl
      : existingMetadata?.imageDarkUrl;

    // Validate merged values
    if (mergedChannel === NotificationChannel.ZALO && !mergedZaloOaId) {
      throw new BaseException(Errors.NOTIFICATION.ZALO_NOT_CONFIGURED);
    }
    if (mergedChannel === NotificationChannel.EMAIL && (!mergedSubject || !mergedSubject.trim())) {
      throw new BaseException(Errors.NOTIFICATION.EMAIL_SUBJECT_REQUIRED);
    }

    // Extract @keys from original message from FE (before merging)
    // Only process if FE sent a new message
    // BE will auto-extract all params from message, FE doesn't need to send params
    const messageToProcess = data.message !== undefined ? data.message : mergedMessage;
    const atKeys = extractAtKeys(messageToProcess);

    // Build initial params map (empty by default, BE will auto-populate from message)
    const paramsMap = new Map<string, { internalKey: string; externalKey: string }>();

    // Convert @keys to mention tags if they don't exist in params
    const existingKeysSet = new Set(paramsMap.keys());
    let processedMessage = mergedMessage;
    if (data.message !== undefined && messageToProcess && atKeys.length > 0) {
      // Only convert if FE sent a new message
      processedMessage = convertAtKeysToMentionTags(messageToProcess, existingKeysSet);

      // Add new keys from @keys that don't exist in params
      atKeys.forEach((key) => {
        if (!paramsMap.has(key)) {
          paramsMap.set(key, {
            internalKey: key,
            externalKey: `{{${key}}}`,
          });
        }
      });
    }

    // Normalize text fields (this will convert remaining @keys to {{key}})
    const normalizedSubject = normalizeTemplateText(mergedSubject);
    const normalizedTitle = normalizeTemplateText(mergedTitle);
    const normalizedMessage = normalizeTemplateText(processedMessage);

    // Extract keys from normalized texts (including {{key}} from mention tags)
    const keys = extractKeysFromText(normalizedMessage, normalizedSubject, normalizedTitle);

    // Add keys from normalized texts to paramsMap if not already present
    keys.forEach((key) => {
      if (!paramsMap.has(key)) {
        paramsMap.set(key, {
          internalKey: key,
          externalKey: `{{${key}}}`,
        });
      }
    });

    const params = Array.from(paramsMap.values());

    // Build metadata object from subject, title, image urls
    const metadata: any = {};
    if (normalizedSubject) metadata.subject = normalizedSubject;
    if (normalizedTitle) metadata.title = normalizedTitle;
    if (mergedImageUrl) metadata.imageUrl = mergedImageUrl;
    if (mergedImageLightUrl) metadata.imageLightUrl = mergedImageLightUrl;
    if (mergedImageDarkUrl) metadata.imageDarkUrl = mergedImageDarkUrl;

    // Build update data with normalized fields
    const updateData: any = { ...data };
    if (data.message !== undefined) updateData.message = normalizedMessage;
    // Update metadata if any of subject/title/image urls changed
    if (data.subject !== undefined
      || data.title !== undefined
      || data.imageUrl !== undefined
      || data.imageLightUrl !== undefined
      || data.imageDarkUrl !== undefined) {
      updateData.metadata = Object.keys(metadata).length > 0 ? metadata : null;
    }
    // Remove params, subject, title, image urls from updateData as we handle them separately
    delete updateData.params;
    delete updateData.subject;
    delete updateData.title;
    delete updateData.imageUrl;
    delete updateData.imageLightUrl;
    delete updateData.imageDarkUrl;

    return this.notificationTemplateRepository.updateTemplateWithParams(
      platformId,
      id,
      updateData,
      params,
    );
  }
}
