import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiOkResponse } from '@nestjs/swagger';
import { FeatureFlag } from '@n-decorators';
import { FeatureFlagGuard } from '@n-guards/feature-flag.guard';
import { FeatureFlagsService } from '@n-modules/shared-service/feature-flags/feature-flags.service';

@Controller()
@ApiTags('Default')
export class AppController {
  constructor(
    private readonly featureFlagsService: FeatureFlagsService,
  ) { }

  @Get()
  @ApiOperation({ summary: 'Health check endpoint' })
  @ApiOkResponse({ description: 'Returns healthy status' })
  async root(): Promise<string> {
    return 'Healthy';
  }

  @Get('feature-flag-example')
  @UseGuards(FeatureFlagGuard)
  @FeatureFlag('new-branch-name')
  @ApiOperation({ summary: 'Example endpoint protected by feature flag' })
  @ApiOkResponse({ description: 'Feature is enabled' })
  async featureFlagExample(): Promise<{ message: string; featureEnabled: boolean }> {
    return {
      message: 'This endpoint is only accessible when "new-branch-name" is enabled',
      featureEnabled: true,
    };
  }

  @Get('conditional-feature-example')
  @UseGuards(FeatureFlagGuard)
  @FeatureFlag('conditional-feature', { throwOnDisabled: false })
  @ApiOperation({ summary: 'Example endpoint with conditional feature flag' })
  @ApiOkResponse({ description: 'Returns different response based on feature flag status' })
  async conditionalFeatureExample(): Promise<{ message: string; usingNewFeature: boolean }> {
    const isEnabled = this.featureFlagsService.isEnabled('conditional-feature');

    if (isEnabled) {
      return {
        message: 'Using new feature implementation',
        usingNewFeature: true,
      };
    }

    return {
      message: 'Using old feature implementation',
      usingNewFeature: false,
    };
  }

  @Get('feature-variant-example')
  @UseGuards(FeatureFlagGuard)
  @FeatureFlag('variant-feature')
  @ApiOperation({ summary: 'Example endpoint using feature variant for A/B testing' })
  @ApiOkResponse({ description: 'Returns variant information' })
  async featureVariantExample(): Promise<{ message: string; variant: string }> {
    const variant = this.featureFlagsService.getVariant('variant-feature');

    if (variant.enabled && variant.name === 'variant-a') {
      return {
        message: 'You are seeing variant A',
        variant: 'variant-a',
      };
    }

    if (variant.enabled && variant.name === 'variant-b') {
      return {
        message: 'You are seeing variant B',
        variant: 'variant-b',
      };
    }

    return {
      message: 'Feature is disabled or no variant assigned',
      variant: 'disabled',
    };
  }
}
