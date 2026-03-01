import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  initialize,
  Unleash,
  Context,
  Variant,
} from 'unleash-client';
import { ClsService } from 'nestjs-cls';

@Injectable()
export class FeatureFlagsService implements OnModuleInit, OnModuleDestroy {
  private client?: Unleash;

  private readonly url: string;

  private readonly appName: string;

  private readonly instanceId: string;

  private readonly apiToken?: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly cls: ClsService,
  ) {
    this.url = process.env.UNLEASH_URL || 'https://flag.butcher.io.vn/api/';
    this.appName = process.env.UNLEASH_APP_NAME || 'o2-clinic-backend';
    this.instanceId = process.env.UNLEASH_INSTANCE_ID || 'o2-clinic-backend-instance';
    this.apiToken = process.env.UNLEASH_API_TOKEN;
  }

  async onModuleInit(): Promise<void> {
    this.client = initialize({
      url: this.url,
      appName: this.appName,
      instanceId: this.instanceId,
      customHeaders: this.apiToken ? { Authorization: this.apiToken } : undefined,
      strategies: [],
      disableMetrics: false,
    });
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client) this.client.destroy();
  }

  private buildContextFromCls(): {
    userId?: number;
    branchIds?: number[];
    titleIds?: number[];
    platformId?: number;
  } | undefined {
    const userId = this.cls.get<number>('user.id');
    const branchIds = this.cls.get<number[]>('user.branchIds');
    const titleIds = this.cls.get<number[]>('user.titleIds');
    const platformId = this.cls.get<number>('user.platformId');

    if (
      userId === undefined &&
      (!branchIds || branchIds.length === 0) &&
      (!titleIds || titleIds.length === 0) &&
      platformId === undefined
    ) {
      return undefined;
    }

    return {
      userId,
      branchIds,
      titleIds,
      platformId,
    };
  }

  private toUnleashContext(context?: {
    userId?: number;
    branchIds?: number[];
    titleIds?: number[];
    platformId?: number;
  }): Context {
    return {
      userId: context?.userId ? String(context.userId) : undefined,
      properties: {
        branchIds: context?.branchIds ? `,${context.branchIds.join(',')},` : undefined,
        titleIds: context?.titleIds ? `,${context.titleIds.join(',')},` : undefined,
        platformId: context?.platformId ? String(context.platformId) : undefined,
      },
    };
  }

  isEnabled(
    featureKey: string,
    context?: { userId?: number; branchIds?: number[]; titleIds?: number[]; platformId?: number },
  ): boolean {
    if (!this.client) return false;

    const resolved = context ?? this.buildContextFromCls();
    const unleashContext: Context = this.toUnleashContext(resolved);

    return this.client.isEnabled(featureKey, unleashContext);
  }

  getVariant(
    featureKey: string,
    context?: { userId?: number; branchIds?: number[]; titleIds?: number[]; platformId?: number },
  ): Variant {
    if (!this.client) return { name: 'disabled', enabled: false };

    const resolved = context ?? this.buildContextFromCls();
    const unleashContext: Context = this.toUnleashContext(resolved);

    return this.client.getVariant(featureKey, unleashContext);
  }

  getAllEnabledFeatureNames(): string[] {
    if (!this.client) return [];
    return this.client
      .getFeatureToggleDefinitions()
      .filter((def) => this.client?.isEnabled(def.name))
      .map((def) => def.name);
  }
}
