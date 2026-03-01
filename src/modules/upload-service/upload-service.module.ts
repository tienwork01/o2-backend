import { Module } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { UploadController } from './upload-service.controller';
import { UploadFileService } from './upload-service.service';
import { UploadFileServiceAbstract } from './upload-service.abstract';
import { UploadServiceGrpcController } from './upload-service-grpc.controller';

@Module({
  providers: [{
    provide: UploadFileServiceAbstract,
    useClass: UploadFileService,
  },
  PrismaService,
  ],
  controllers: [UploadController, UploadServiceGrpcController],
  exports: [UploadFileServiceAbstract],
})
export class UploadServiceModule {}
