import { PermissionGuard } from '@n-guards/permission.guard';
import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { ReportMetabaseController } from './report-metabase.controller';
import { ReportMetabaseRepository } from './report-metabase.repository';
import { ReportMetabaseService } from './report-metabase.service';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'AUTH_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('auth-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [ReportMetabaseController],
  providers: [ReportMetabaseService, ReportMetabaseRepository, PermissionGuard],
  exports: [ReportMetabaseRepository],
})
export class ReportMetabaseModule { }
