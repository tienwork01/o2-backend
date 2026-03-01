import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { PrismaReplicaService } from './prisma-replica.service';
import { PrismaReportService } from './prisma-report.service';

@Global()
@Module({
  providers: [PrismaService, PrismaReplicaService, PrismaReportService],
  exports: [PrismaService, PrismaReplicaService, PrismaReportService],
})
export class PrismaModule { }
