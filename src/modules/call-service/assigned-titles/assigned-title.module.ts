import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from '../../../grpc-client.options';
import { CategoryModule } from '../categories/category.module';
import { AssignedTitleController } from './assigned-title.controller';
import { AssignedTitleRepository } from './assigned-title.repository';
import { AssignedTitleService } from './assigned-title.service';

@Module({
  imports: [
    CategoryModule,
    ClientsModule.registerAsync([
      {
        name: 'AUTH_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('auth-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [AssignedTitleController],
  providers: [AssignedTitleService, AssignedTitleRepository],
  exports: [AssignedTitleRepository],
})
export class AssignedTitleModule { }
