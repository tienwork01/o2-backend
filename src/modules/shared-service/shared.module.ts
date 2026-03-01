import { Global, Module } from '@nestjs/common';
import { StreamingModule } from './streaming/steaming.module';
import { FeatureFlagsModule } from './feature-flags/feature-flags.module';

@Global()
@Module({
  imports: [StreamingModule, FeatureFlagsModule],
  exports: [StreamingModule, FeatureFlagsModule],
})
export class SharedServiceModule {}
