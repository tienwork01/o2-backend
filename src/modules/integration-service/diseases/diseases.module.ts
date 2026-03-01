import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from '../../../grpc-client.options';
import { DiseasesController } from './diseases.controller';
import { DiseasesRepository } from './diseases.repository';
import { DiseasesService } from './diseases.service';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'FORM_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('form-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [DiseasesController],
  providers: [DiseasesService, DiseasesRepository],
  exports: [DiseasesService, DiseasesRepository],
})
export class DiseasesModule { }
