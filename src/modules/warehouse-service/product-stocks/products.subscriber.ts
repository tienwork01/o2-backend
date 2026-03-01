import { redisTopics } from '@n-constants/redis-topic.constant';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { UpdateProductEventDto } from '@n-modules/product-service/products/dto/event.dto';
import { Controller } from '@nestjs/common';
import { EventPattern, Payload, Transport } from '@nestjs/microservices';

@Controller()
export class ProductsSubscriber {
  constructor(private readonly prisma: PrismaService) {}

  @EventPattern(redisTopics.UPDATE_PRODUCT, Transport.REDIS)
  updateProductInfoInProductStocks(@Payload() data: UpdateProductEventDto) {
    return this.prisma.warehouseServiceProductStock.updateMany({
      where: {
        productId: data.productId,
      },
      data: {
        productName: data.productName,
        sku: data.sku,
        uomId: data.uomId,
        uomName: data.uomName,
      },
    });
  }
}
