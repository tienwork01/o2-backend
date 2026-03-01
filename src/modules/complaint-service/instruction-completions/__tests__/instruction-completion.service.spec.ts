import { Test, TestingModule } from '@nestjs/testing';
import { InstructionCompletionService } from '../instruction-completion.service';
import { InstructionCompletionRepository } from '../instruction-completion.repository';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { ToggleCompletionDto } from '../dto/toggle-completion.dto';

describe('InstructionCompletionService', () => {
  let service: InstructionCompletionService;
  let repository: InstructionCompletionRepository;
  let prisma: PrismaService;

  const mockInstruction = {
    id: 1,
    platformId: 1,
    branchId: 1,
    titleId: 1,
    topicId: 1,
    instruction: 'Kiểm tra tiến độ tư vấn hiện tại',
    index: 0,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockComplaint = {
    id: 123,
    platformId: 1,
    type: 'COMPLAINT' as any,
    branchId: 1,
    titleId: 1,
    levelId: 1,
    statusId: 1,
    contactSourceId: 1,
    scopeId: 1,
    customerId: 1,
    customerName: 'Test Customer',
    customerPhone: '0123456789',
    departmentId: 1,
    groupTopicId: 1,
    staffId: 1,
    staffName: 'Test Staff',
    staffTitleId: 1,
    processorId: 1,
    processorName: 'Test Processor',
    processorTitleId: 1,
    creatorId: 1,
    creatorName: 'Test Creator',
    creatorTitleId: 1,
    solution: 'Test Solution',
    issue: 'Test Issue',
    rating: 5,
    processedAt: new Date(),
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    complaintDate: new Date(),
  };

  const mockRole = {
    id: 1,
    platformId: 1,
    name: 'Dược sĩ tư vấn',
    description: 'Test Description',
    address: 'Test Address',
    color: '#000000',
    categoryType: 'title' as any,
    metadata: {},
    isDefault: false,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockCompletion = {
    id: 10,
    platformId: 1,
    complaintId: 123,
    instructionId: 1,
    instruction: 'Kiểm tra tiến độ tư vấn hiện tại',
    roleId: 1,
    completedBy: 5,
    completedByName: 'Nguyễn Hữu Đăng',
    isCompleted: true,
    createdAt: new Date('2025-05-15T10:45:00.000Z'),
    updatedAt: new Date('2025-05-15T10:45:00.000Z'),
  };

  const mockCompletionsByComplaint = {
    roles: [
      {
        roleId: 1,
        roleName: 'Dược sĩ tư vấn',
        instructions: [
          {
            instructionId: 1,
            instruction: 'Kiểm tra tiến độ tư vấn hiện tại',
            completions: [
              {
                id: 10,
                isCompleted: true,
                completedBy: 5,
                completedByName: 'Nguyễn Hữu Đăng',
                createdAt: new Date('2025-05-15T10:45:00.000Z'),
              },
            ],
            latestStatus: true,
            lastUpdated: new Date('2025-05-15T10:45:00.000Z'),
            lastUpdatedBy: 'Nguyễn Hữu Đăng',
          },
        ],
      },
    ],
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InstructionCompletionService,
        {
          provide: InstructionCompletionRepository,
          useValue: {
            create: jest.fn(),
            findByComplaint: jest.fn(),
            findLatestByInstructionAndComplaint: jest.fn(),
            findById: jest.fn(),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            complaintServiceInstruction: {
              findFirst: jest.fn(),
            },
            complaintServiceComplaint: {
              findFirst: jest.fn(),
            },
            complaintServiceCategory: {
              findFirst: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<InstructionCompletionService>(InstructionCompletionService);
    repository = module.get<InstructionCompletionRepository>(InstructionCompletionRepository);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('markCompletion', () => {
    it('should create completion record successfully', async () => {
      // Arrange
      jest.spyOn(prisma.complaintServiceInstruction, 'findFirst').mockResolvedValue(mockInstruction);
      jest.spyOn(prisma.complaintServiceComplaint, 'findFirst').mockResolvedValue(mockComplaint);
      jest.spyOn(repository, 'create').mockResolvedValue(mockCompletion);

      // Act
      const result = await service.markCompletion(
        1, // platformId
        1, // instructionId
        123, // complaintId
        1, // roleId
        5, // completedBy
        'Nguyễn Hữu Đăng', // completedByName
        true, // isCompleted
      );

      // Assert
      expect(result).toEqual(mockCompletion);
      expect(prisma.complaintServiceInstruction.findFirst).toHaveBeenCalledWith({
        where: {
          id: 1,
          platformId: 1,
          isActive: true,
        },
      });
      expect(prisma.complaintServiceComplaint.findFirst).toHaveBeenCalledWith({
        where: {
          id: 123,
          platformId: 1,
          isActive: true,
        },
      });
      expect(repository.create).toHaveBeenCalledWith({
        platformId: 1,
        complaintId: 123,
        instructionId: 1,
        instruction: 'Kiểm tra tiến độ tư vấn hiện tại',
        roleId: 1,
        completedBy: 5,
        completedByName: 'Nguyễn Hữu Đăng',
        isCompleted: true,
      });
    });

    it('should throw error when instruction not found', async () => {
      // Arrange
      jest.spyOn(prisma.complaintServiceInstruction, 'findFirst').mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.markCompletion(1, 1, 123, 1, 5, 'Nguyễn Hữu Đăng', true),
      ).rejects.toThrow(BaseException);
      await expect(
        service.markCompletion(1, 1, 123, 1, 5, 'Nguyễn Hữu Đăng', true),
      ).rejects.toThrow(Errors.COMPLAINT.INSTRUCTION_NOT_FOUND.message);
    });

    it('should throw error when complaint not found', async () => {
      // Arrange
      jest.spyOn(prisma.complaintServiceInstruction, 'findFirst').mockResolvedValue(mockInstruction);
      jest.spyOn(prisma.complaintServiceComplaint, 'findFirst').mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.markCompletion(1, 1, 123, 1, 5, 'Nguyễn Hữu Đăng', true),
      ).rejects.toThrow(BaseException);
      await expect(
        service.markCompletion(1, 1, 123, 1, 5, 'Nguyễn Hữu Đăng', true),
      ).rejects.toThrow(Errors.COMPLAINT.COMPLAINT_NOT_FOUND.message);
    });
  });

  describe('getCompletionsByComplaint', () => {
    it('should return completions grouped by role', async () => {
      // Arrange
      jest.spyOn(prisma.complaintServiceComplaint, 'findFirst').mockResolvedValue(mockComplaint);
      jest.spyOn(repository, 'findByComplaint').mockResolvedValue(mockCompletionsByComplaint);
      jest.spyOn(prisma.complaintServiceCategory, 'findFirst').mockResolvedValue(mockRole);

      // Act
      const result = await service.getCompletionsByComplaint(123, 1);

      // Assert
      expect(result).toEqual({
        roles: [
          {
            roleId: 1,
            roleName: 'Dược sĩ tư vấn',
            instructions: [
              {
                instructionId: 1,
                instruction: 'Kiểm tra tiến độ tư vấn hiện tại',
                completions: [
                  {
                    id: 10,
                    isCompleted: true,
                    completedBy: 5,
                    completedByName: 'Nguyễn Hữu Đăng',
                    createdAt: new Date('2025-05-15T10:45:00.000Z'),
                  },
                ],
                latestStatus: true,
                lastUpdated: new Date('2025-05-15T10:45:00.000Z'),
                lastUpdatedBy: 'Nguyễn Hữu Đăng',
              },
            ],
          },
        ],
      });
      expect(prisma.complaintServiceComplaint.findFirst).toHaveBeenCalledWith({
        where: {
          id: 123,
          platformId: 1,
          isActive: true,
        },
      });
      expect(repository.findByComplaint).toHaveBeenCalledWith(123, 1);
    });

    it('should throw error when complaint not found', async () => {
      // Arrange
      jest.spyOn(prisma.complaintServiceComplaint, 'findFirst').mockResolvedValue(null);

      // Act & Assert
      await expect(service.getCompletionsByComplaint(123, 1)).rejects.toThrow(BaseException);
      await expect(service.getCompletionsByComplaint(123, 1)).rejects.toThrow(
        Errors.COMPLAINT.COMPLAINT_NOT_FOUND.message,
      );
    });

    it('should handle missing role name gracefully', async () => {
      // Arrange
      jest.spyOn(prisma.complaintServiceComplaint, 'findFirst').mockResolvedValue(mockComplaint);
      jest.spyOn(repository, 'findByComplaint').mockResolvedValue(mockCompletionsByComplaint);
      jest.spyOn(prisma.complaintServiceCategory, 'findFirst').mockResolvedValue(null);

      // Act
      const result = await service.getCompletionsByComplaint(123, 1);

      // Assert
      expect(result.roles[0].roleName).toBe('Role 1');
    });
  });

  describe('toggleCompletion', () => {
    it('should toggle completion status successfully', async () => {
      // Arrange
      const toggleDto: ToggleCompletionDto = { isCompleted: false };
      jest.spyOn(service, 'markCompletion').mockResolvedValue({
        ...mockCompletion,
        isCompleted: false,
      });

      // Act
      const result = await service.toggleCompletion(
        1, // platformId
        1, // instructionId
        123, // complaintId
        1, // roleId
        5, // completedBy
        'Nguyễn Hữu Đăng', // completedByName
        toggleDto,
      );

      // Assert
      expect(result.isCompleted).toBe(false);
      expect(service.markCompletion).toHaveBeenCalledWith(1, 1, 123, 1, 5, 'Nguyễn Hữu Đăng', false);
    });
  });

  describe('getRoleName', () => {
    it('should return role name when found', async () => {
      // Arrange
      jest.spyOn(prisma.complaintServiceCategory, 'findFirst').mockResolvedValue(mockRole);

      // Act
      const result = await (service as any).getRoleName(1, 1);

      // Assert
      expect(result).toBe('Dược sĩ tư vấn');
    });

    it('should return fallback name when role not found', async () => {
      // Arrange
      jest.spyOn(prisma.complaintServiceCategory, 'findFirst').mockResolvedValue(null);

      // Act
      const result = await (service as any).getRoleName(1, 1);

      // Assert
      expect(result).toBe('Role 1');
    });
  });
});
