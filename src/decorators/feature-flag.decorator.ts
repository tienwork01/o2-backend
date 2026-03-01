import { SetMetadata } from '@nestjs/common';

export const FEATURE_FLAG_KEY = 'featureFlag';

/**
 * Decorator to enable feature flag check on a route handler or controller
 * 
 * @param featureKey - The feature flag key to check
 * @param options - Optional configuration
 * @param options.throwOnDisabled - Throw exception if feature is disabled (default: true)
 * @param options.customContext - Optional custom context to override CLS context
 * 
 * @example
 * ```typescript
 * @Get('new-feature')
 * @FeatureFlag('new-feature-key') // Use kebab-case (hyphens) for feature flag names
 * async getNewFeature() {
 *   return this.service.getNewFeature();
 * }
 * ```
 * 
 * @example
 * ```typescript
 * @Get('conditional-feature')
 * @FeatureFlag('conditional-feature', { throwOnDisabled: false })
 * async getFeature() {
 *   // Guard will pass even if feature is disabled
 *   // You can check manually in the method
 * }
 * ```
 */
export const FeatureFlag = (
  featureKey: string,
  options?: {
    throwOnDisabled?: boolean;
    customContext?: {
      userId?: number;
      branchIds?: number[];
      titleIds?: number[];
      platformId?: number;
    };
  },
) => SetMetadata(FEATURE_FLAG_KEY, { featureKey, ...options });

