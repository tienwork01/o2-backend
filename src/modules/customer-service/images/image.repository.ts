import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ImageRepository {
  constructor(private readonly prismaService: PrismaService) {}
}
