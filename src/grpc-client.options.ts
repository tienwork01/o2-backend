import { ReflectionService } from '@grpc/reflection';
import { ClientOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';

export const grpcClientOptions = (protoFileName: string = 'auth-services.proto'): ClientOptions => ({
  transport: Transport.GRPC,
  options: {
    package: 'communication',
    protoPath: join(__dirname, `./protos/${protoFileName}`),
    onLoadPackageDefinition: (pkg, server) => {
      new ReflectionService(pkg).addToServer(server);
    },
  },
});

export const grpcClientFullOptions: ClientOptions = {
  transport: Transport.GRPC,
  options: {
    package: 'communication',
    protoPath: [
      join(__dirname, './protos/customer-services.proto'),
      join(__dirname, './protos/order-services.proto'),
      join(__dirname, './protos/product-services.proto'),
      join(__dirname, './protos/warehouse-services.proto'),
      join(__dirname, './protos/schedule-services.proto'),
      join(__dirname, './protos/form-services.proto'),
      join(__dirname, './protos/clinic-services.proto'),
      join(__dirname, './protos/auth-services.proto'),
      join(__dirname, './protos/complaint-services.proto'),
      join(__dirname, './protos/notification-services.proto'),
      join(__dirname, './protos/promotion-services.proto'),
      join(__dirname, './protos/report-services.proto'),
      join(__dirname, './protos/purchasing-services.proto'),
      join(__dirname, './protos/integration-services.proto'),
      join(__dirname, './protos/upload-services.proto'),
      join(__dirname, './protos/category-services.proto'),
    ],
    onLoadPackageDefinition: (pkg, server) => {
      new ReflectionService(pkg).addToServer(server);
    },
  },
};
