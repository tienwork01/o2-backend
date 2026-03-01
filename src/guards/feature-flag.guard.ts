import { Errors } from '@n-constants';
import { FEATURE_FLAG_KEY } from '@n-decorators/feature-flag.decorator';
import { BaseException } from '@n-exceptions';
import { FeatureFlagsService } from '@n-modules/shared-service/feature-flags/feature-flags.service';
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

@Injectable()
export class FeatureFlagGuard implements CanActivate {
  private readonly logger = new Logger(FeatureFlagGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly featureFlagsService: FeatureFlagsService,
  ) { }

  canActivate(context: ExecutionContext): boolean {
    const featureFlagConfig = this.reflector.getAllAndOverride<{
      featureKey: string;
      throwOnDisabled?: boolean;
      customContext?: {
        userId?: number;
        branchIds?: number[];
        titleIds?: number[];
        platformId?: number;
      };
    }>(
      FEATURE_FLAG_KEY,
      [context.getHandler(), context.getClass()],
    );

    // No feature flag decorator, allow access
    if (!featureFlagConfig) {
      return true;
    }

    const { featureKey, throwOnDisabled = true, customContext } = featureFlagConfig;

    // Check if feature is enabled
    const isEnabled = this.featureFlagsService.isEnabled(featureKey, customContext);

    if (!isEnabled) {
      if (throwOnDisabled) {
        const request = context.switchToHttp().getRequest();
        this.logger.warn(
          `[BLOCKED] ${request.method} ${request.url} - Feature flag "${featureKey}" is disabled`,
        );
        throw new BaseException(Errors.FEATURE_FLAGS.NOT_AVAILABLE_FOR_USER(featureKey));
      }
      // If throwOnDisabled is false, allow access but feature is disabled
      return true;
    }

    return true;
  }
}

