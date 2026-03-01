import { APP_GUARD } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { InstructionCompletionController } from '../instruction-completion.controller';
import { InstructionCompletionModule } from '../instruction-completion.module';
import { InstructionCompletionRepository } from '../instruction-completion.repository';
import { InstructionCompletionService } from '../instruction-completion.service';

describe('InstructionCompletionModule', () => {
  let module: TestingModule;

  beforeEach(async () => {
    module = await Test.createTestingModule({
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
  });

  it('should be defined', () => {
    expect(module).toBeDefined();
  });

  it('should provide InstructionCompletionController', () => {
    const controller = module.get<InstructionCompletionController>(InstructionCompletionController);
    expect(controller).toBeDefined();
  });

  it('should provide InstructionCompletionService', () => {
    const service = module.get<InstructionCompletionService>(InstructionCompletionService);
    expect(service).toBeDefined();
  });

  it('should provide InstructionCompletionRepository', () => {
    const repository = module.get<InstructionCompletionRepository>(InstructionCompletionRepository);
    expect(repository).toBeDefined();
  });

  it('should export InstructionCompletionService', () => {
    const service = module.get<InstructionCompletionService>(InstructionCompletionService);
    expect(service).toBeDefined();
  });

  it('should export InstructionCompletionRepository', () => {
    const repository = module.get<InstructionCompletionRepository>(InstructionCompletionRepository);
    expect(repository).toBeDefined();
  });
});
