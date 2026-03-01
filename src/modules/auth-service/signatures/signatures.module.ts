import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { UsersModule } from '../users/users.module';
import { SignaturesController } from './signatures.controller';
import { SignaturesJob } from './signatures.job';
import { SignaturesRepository } from './signatures.repository';
import { SignaturesService } from './signatures.service';

@Module({
  imports: [
    UsersModule,
    ClientsModule.registerAsync([
      {
        name: 'NOTIFICATION_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('notification-services.proto') }),
        inject: [],
      }]),
  ],
  controllers: [SignaturesController],
  providers: [SignaturesService, SignaturesRepository, SignaturesJob],
  exports: [SignaturesService, SignaturesRepository],
})
export class SignaturesModule {}
