# O2 skin - backend

## For developer

### Docker Compose

- to run compose (BE-db-redis):

```sh
./script-docker/start-dev-docker-compose.sh
```

- to watch backend log

```sh
./script-docker/log-backend.sh
```

- to stop compose

```sh
./script-docker/stop-dev-docker-compose.sh
```

## Dependencies

- class-validator: ValidationPipe
- class-transformer: DTOs
- cli-color: color for cli in terminal
- cors
- express
- graphql-subscriptions
- iterare (data Array)
- object-hash (hash object in JS)

## Hot Reload

## Permission

- Edit `_PermissionNameType_` in schema.prisma
- Update enum permission in constants/permission path folder
- Update permission.type.ts to use permission in @Permission decorator

## Feature Flags

The project uses [Unleash](https://www.getunleash.io/) for feature flag management. The `FeatureFlagsService` is a global service that can be injected into any controller or service.

### Configuration

Set the following environment variables:

```env
UNLEASH_URL=https://beta-api.o2skin.asia/api/
UNLEASH_APP_NAME=o2-clinic-backend
UNLEASH_INSTANCE_ID=o2-clinic-backend-instance
UNLEASH_API_TOKEN=your-api-token
```

### Naming Convention

**Use kebab-case (hyphens) for feature flag names:**

✅ **Good examples:**
- `new-dashboard-feature`
- `conditional-feature`
- `variant-feature`
- `new-branch-name`

❌ **Avoid:**
- `new_dashboard_feature` (snake_case - not recommended)
- `newDashboardFeature` (camelCase - not recommended)
- `NewDashboardFeature` (PascalCase - not recommended)

**Why kebab-case?**
- Consistent with REST API conventions (URLs use hyphens)
- More readable in URLs and API endpoints
- Aligns with web standards
- Avoids confusion with variable naming conventions

### Usage

#### 1. For a small feature within an API endpoint

Add conditional logic in your endpoint:

```typescript
import { FeatureFlagsService } from '@n-modules/shared-service/feature-flags/feature-flags.service';

@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly featureFlags: FeatureFlagsService,
  ) {}

  @Get(':id')
  async findOne(@Param('id') id: number) {
    const user = await this.usersService.findOne(id);
    
    // Conditional feature: add new field if feature is enabled
    if (this.featureFlags.isEnabled('new-user-profile-feature')) {
      user.newField = await this.getNewField(id);
    }
    
    return user;
  }
}
```

#### 2. For an entire API endpoint

Guard the entire endpoint with a feature flag:

```typescript
@Controller('reports')
export class ReportsController {
  constructor(
    private readonly reportsService: ReportsService,
    private readonly featureFlags: FeatureFlagsService,
  ) {}

  @Get('new-dashboard')
  async getNewDashboard() {
    // Guard entire endpoint with feature flag
    if (!this.featureFlags.isEnabled('new-dashboard-feature')) {
      throw new NotFoundException('Feature not available');
    }
    
    return this.reportsService.getNewDashboard();
  }
}
```

#### 3. With custom context

Override context from CLS if needed:

```typescript
const isEnabled = this.featureFlags.isEnabled('feature-key', {
  userId: 123,
  branchIds: [1, 2, 3],
  titleIds: [4, 5],
  platformId: 1,
});
```

#### 4. Get variant for A/B testing

```typescript
const variant = this.featureFlags.getVariant('pricing-experiment');
if (variant.enabled && variant.name === 'variant-a') {
  // Use variant A logic
} else if (variant.enabled && variant.name === 'variant-b') {
  // Use variant B logic
}
```

### Using Feature Flag Guard with Decorator

You can use the `@FeatureFlag()` decorator with `FeatureFlagGuard` to protect entire endpoints:

#### 1. Apply guard to a specific endpoint

```typescript
import { Controller, Get, UseGuards } from '@nestjs/common';
import { FeatureFlag } from '@n-decorators';
import { FeatureFlagGuard } from '@n-guards';

@Controller('reports')
export class ReportsController {
  @Get('new-dashboard')
  @UseGuards(FeatureFlagGuard)
  @FeatureFlag('new-dashboard-feature')
  async getNewDashboard() {
    return this.reportsService.getNewDashboard();
  }
}
```

#### 2. Apply guard to entire controller

```typescript
import { Controller, UseGuards } from '@nestjs/common';
import { FeatureFlag } from '@n-decorators';
import { FeatureFlagGuard } from '@n-guards';

@Controller('beta-features')
@UseGuards(FeatureFlagGuard)
export class BetaFeaturesController {
  @Get('feature-a')
  @FeatureFlag('beta-feature-a')
  async getFeatureA() {
    return this.service.getFeatureA();
  }

  @Get('feature-b')
  @FeatureFlag('beta-feature-b')
  async getFeatureB() {
    return this.service.getFeatureB();
  }
}
```

#### 3. With custom context

```typescript
@Get('custom-feature')
@UseGuards(FeatureFlagGuard)
@FeatureFlag('custom-feature', {
  customContext: {
    platformId: 1,
    branchIds: [1, 2, 3],
  },
})
async getCustomFeature() {
  return this.service.getCustomFeature();
}
```

#### 4. Allow access even if feature is disabled

```typescript
@Get('conditional-feature')
@UseGuards(FeatureFlagGuard)
@FeatureFlag('conditional-feature', { throwOnDisabled: false })
async getConditionalFeature() {
  // Guard will pass even if feature is disabled
  // You can manually check feature flag status in the method
  const isEnabled = this.featureFlags.isEnabled('conditional-feature');
  if (isEnabled) {
    return this.service.getNewFeature();
  }
  return this.service.getOldFeature();
}
```

### Notes

- The service automatically retrieves context (userId, branchIds, titleIds, platformId) from CLS if no context is provided
- The `FeatureFlagsModule` is marked as `@Global()`, so it can be injected into any controller/service
- If the client is not initialized, `isEnabled()` returns `false` and `getVariant()` returns `{ name: 'disabled', enabled: false }`
- Context is automatically set by `RequestInterceptor` from the authenticated user
- When using `@FeatureFlag()` decorator, the guard will throw `NotFoundException` if the feature is disabled and `throwOnDisabled` is `true` (default)

## gRPC

The project uses gRPC for inter-service communication. gRPC services are defined using `.proto` files and implemented using NestJS microservices.

### Proto Files

Proto files are located in `src/protos/` directory:

- `auth-services.proto`
- `clinic-services.proto`
- `complaint-services.proto`
- `customer-services.proto`
- `form-services.proto`
- `integration-services.proto`
- `notification-services.proto`
- `order-services.proto`
- `product-services.proto`
- `promotion-services.proto`
- `purchasing-services.proto`
- `report-services.proto`
- `schedule-services.proto`
- `upload-services.proto`
- `warehouse-services.proto`

### Creating a gRPC Service

#### 1. Define the service in a `.proto` file

```protobuf
syntax = "proto3";
package communication;

service YourService {
    rpc yourMethod (YourMethodRequest) returns (YourMethodResponse);
}

message YourMethodRequest {
    int32 platformId = 1;
    string someField = 2;
}

message YourMethodResponse {
    bool success = 1;
    string message = 2;
}
```

#### 2. Generate TypeScript types (if needed)

After updating `.proto` files, you may need to regenerate TypeScript types:

```bash
# Run this to use make proto:

export PATH=$PATH:$(pwd)/node_modules/.bin

make proto

```

#### 3. Create a gRPC Controller

```typescript
import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';

@Controller()
export class YourServiceGrpcController {
  constructor(
    private readonly yourService: YourService,
  ) {}

  @GrpcMethod('YourService', 'yourMethod')
  async yourMethod(data: { platformId: number; someField: string }) {
    const { platformId, someField } = data;
    
    const result = await this.yourService.process(platformId, someField);
    
    return {
      success: true,
      message: 'Success',
    };
  }
}
```

#### 4. Register the controller in your module

```typescript
import { Module } from '@nestjs/common';
import { YourServiceGrpcController } from './your-service-grpc.controller';
import { YourServiceModule } from './your-service/your-service.module';

@Module({
  imports: [YourServiceModule],
  controllers: [YourServiceGrpcController],
  providers: [],
  exports: [],
})
export class YourServiceModule { }
```

#### 5. Add proto file to grpc-client.options.ts

If creating a new service, add the proto file path to `grpcClientFullOptions`:

```typescript
export const grpcClientFullOptions: ClientOptions = {
  transport: Transport.GRPC,
  options: {
    package: 'communication',
    protoPath: [
      // ... existing proto files
      join(__dirname, './protos/your-services.proto'),
    ],
    // ...
  },
};
```

### gRPC Configuration

The gRPC microservice is configured in `src/main.ts`:

```typescript
app.connectMicroservice<MicroserviceOptions>(grpcClientFullOptions);
await app.startAllMicroservices();
```

### gRPC Method Decorator

Use `@GrpcMethod(serviceName, methodName)` decorator:

- `serviceName`: The service name as defined in the `.proto` file
- `methodName`: The method name as defined in the `.proto` file

### Example

See `src/modules/promotion-service/promotion-service-grpc.controller.ts` for a complete example of a gRPC controller implementation.
