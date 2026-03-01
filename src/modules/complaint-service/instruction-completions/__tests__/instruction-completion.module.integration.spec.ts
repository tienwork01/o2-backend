import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { InstructionCompletionModule } from '../instruction-completion.module';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { APP_GUARD } from '@nestjs/core';

describe('InstructionCompletionModule Integration', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [InstructionCompletionModule],
      providers: [
        {
          provide: APP_GUARD,
          useValue: {
            canActivate: jest.fn(() => true),
          },
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    prisma = moduleFixture.get<PrismaService>(PrismaService);
    
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('should be defined', () => {
    expect(app).toBeDefined();
  });

  it('should have PrismaService available', () => {
    expect(prisma).toBeDefined();
  });

  it('should be able to access complaint service instruction completion table', async () => {
    // This test verifies that the Prisma schema is properly configured
    // and the table exists (even if empty)
    const result = await prisma.complaintServiceInstructionCompletion.findMany({
      take: 1,
    });
    
    expect(Array.isArray(result)).toBe(true);
  });
});
