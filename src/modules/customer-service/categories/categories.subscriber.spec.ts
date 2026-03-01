import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { CategoriesSubscriber } from './categories.subscriber';

describe('CategoriesSubscriber', () => {
  let controller: CategoriesSubscriber;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriesSubscriber],
      imports: [PrismaService],
    }).compile();

    controller = module.get<CategoriesSubscriber>(CategoriesSubscriber);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
