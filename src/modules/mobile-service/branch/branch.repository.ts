import { Injectable } from '@nestjs/common';
import { CategoryType } from '@prisma/client';
import { PrismaService } from '@n-database/prisma/prisma.service';

@Injectable()
export class BranchRepository {
  constructor(private readonly prisma: PrismaService) { }

  private readonly DEFAULT_DISTANCE = 10;

  async findNearestBranch(platformId: number, lat: number, long: number) {
    const result = await this.prisma.$queryRaw`
      SELECT * FROM (
        SELECT 
          id, 
          name, 
          description, 
          address, 
          metadata,
          (
            6371 * acos(
              cos(radians(${lat})) * 
              cos(radians((metadata->>'latitude')::float)) * 
              cos(radians((metadata->>'longitude')::float) - radians(${long})) + 
              sin(radians(${lat})) * 
              sin(radians((metadata->>'latitude')::float))
            )
          ) AS distance
        FROM category_service_categories
        WHERE 
          platform_id = ${platformId} AND
          category_type::text = ${CategoryType.branch} AND
          is_active = true AND
          metadata->>'latitude' IS NOT NULL AND
          metadata->>'longitude' IS NOT NULL AND
          metadata->>'isShowMobile' = 'true'
      ) AS subquery
      WHERE distance <= ${this.DEFAULT_DISTANCE}
      ORDER BY distance ASC
      LIMIT 1
    `;

    return result[0];
  }
}
