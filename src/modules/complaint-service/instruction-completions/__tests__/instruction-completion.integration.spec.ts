import { Test, TestingModule } from '@nestjs/testing';
import { InstructionCompletionService } from '../instruction-completion.service';
import { InstructionCompletionRepository } from '../instruction-completion.repository';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';

describe('InstructionCompletionService Integration Tests', () => {
  let service: InstructionCompletionService;
  let repository: InstructionCompletionRepository;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InstructionCompletionService,
        InstructionCompletionRepository,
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
            complaintServiceInstructionCompletion: {
              create: jest.fn(),
              findMany: jest.fn(),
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

  describe('End-to-End Workflow', () => {
    it('should complete full instruction completion workflow', async () => {
      // Arrange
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

      // Mock Prisma calls
      jest.spyOn(prisma.complaintServiceInstruction, 'findFirst').mockResolvedValue(mockInstruction);
      jest.spyOn(prisma.complaintServiceComplaint, 'findFirst').mockResolvedValue(mockComplaint);
      jest.spyOn(prisma.complaintServiceCategory, 'findFirst').mockResolvedValue(mockRole);
      jest.spyOn(prisma.complaintServiceInstructionCompletion, 'create').mockResolvedValue(mockCompletion);
      jest.spyOn(prisma.complaintServiceInstructionCompletion, 'findMany').mockResolvedValue([mockCompletion]);

      // Act 1: Mark instruction as completed
      const completionResult = await service.markCompletion(
        1, // platformId
        1, // instructionId
        123, // complaintId
        1, // roleId
        5, // completedBy
        'Nguyễn Hữu Đăng', // completedByName
        true, // isCompleted
      );

      // Assert 1: Completion created successfully
      expect(completionResult).toEqual(mockCompletion);

      // Act 2: Get completions for complaint
      const completionsResult = await service.getCompletionsByComplaint(123, 1);

      // Assert 2: Completions retrieved successfully
      expect(completionsResult.roles).toHaveLength(1);
      expect(completionsResult.roles[0].roleId).toBe(1);
      expect(completionsResult.roles[0].roleName).toBe('Dược sĩ tư vấn');
      expect(completionsResult.roles[0].instructions).toHaveLength(1);
      expect(completionsResult.roles[0].instructions[0].instructionId).toBe(1);
      expect(completionsResult.roles[0].instructions[0].latestStatus).toBe(true);

      // Act 3: Toggle completion to uncompleted
      const toggleResult = await service.toggleCompletion(
        1, // platformId
        1, // instructionId
        123, // complaintId
        1, // roleId
        5, // completedBy
        'Nguyễn Hữu Đăng', // completedByName
        { isCompleted: false }, // toggleDto
      );

      // Assert 3: Completion toggled successfully
      expect(toggleResult.isCompleted).toBe(false);
    });

    it('should handle error scenarios gracefully', async () => {
      // Arrange
      jest.spyOn(prisma.complaintServiceInstruction, 'findFirst').mockResolvedValue(null);

      // Act & Assert: Should throw error when instruction not found
      await expect(
        service.markCompletion(1, 1, 123, 1, 5, 'Nguyễn Hữu Đăng', true),
      ).rejects.toThrow(BaseException);
      await expect(
        service.markCompletion(1, 1, 123, 1, 5, 'Nguyễn Hữu Đăng', true),
      ).rejects.toThrow(Errors.COMPLAINT.INSTRUCTION_NOT_FOUND.message);
    });

    it('should handle multiple roles and instructions', async () => {
      // Arrange
      const mockCompletions = [
        {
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
        },
        {
          id: 11,
          platformId: 1,
          complaintId: 123,
          instructionId: 2,
          instruction: 'Xác nhận thời gian dự kiến',
          roleId: 2,
          completedBy: 7,
          completedByName: 'Trần Văn Nam',
          isCompleted: true,
          createdAt: new Date('2025-05-15T09:30:00.000Z'),
          updatedAt: new Date('2025-05-15T09:30:00.000Z'),
        },
      ];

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

      jest.spyOn(prisma.complaintServiceComplaint, 'findFirst').mockResolvedValue(mockComplaint);
      jest.spyOn(prisma.complaintServiceInstructionCompletion, 'findMany').mockResolvedValue(mockCompletions);
      jest.spyOn(prisma.complaintServiceCategory, 'findFirst')
        .mockResolvedValueOnce({ 
          id: 1, 
          name: 'Dược sĩ tư vấn', 
          platformId: 1, 
          description: 'Test Description',
          address: 'Test Address',
          color: '#000000',
          categoryType: 'title' as any,
          metadata: {},
          isDefault: false,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .mockResolvedValueOnce({ 
          id: 2, 
          name: 'Bác sĩ', 
          platformId: 1, 
          description: 'Test Description',
          address: 'Test Address',
          color: '#000000',
          categoryType: 'title' as any,
          metadata: {},
          isDefault: false,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

      // Act
      const result = await service.getCompletionsByComplaint(123, 1);

      // Assert
      expect(result.roles).toHaveLength(2);
      expect(result.roles[0].roleId).toBe(1);
      expect(result.roles[0].roleName).toBe('Dược sĩ tư vấn');
      expect(result.roles[1].roleId).toBe(2);
      expect(result.roles[1].roleName).toBe('Bác sĩ');
    });
  });

  describe('Data Consistency', () => {
    it('should maintain data consistency across operations', async () => {
      // Arrange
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

      jest.spyOn(prisma.complaintServiceInstruction, 'findFirst').mockResolvedValue(mockInstruction);
      jest.spyOn(prisma.complaintServiceComplaint, 'findFirst').mockResolvedValue(mockComplaint);
      jest.spyOn(prisma.complaintServiceInstructionCompletion, 'create').mockImplementation((data: any) =>
        Promise.resolve({
          id: Math.floor(Math.random() * 1000),
          platformId: data.data.platformId,
          complaintId: data.data.complaintId,
          instructionId: data.data.instructionId,
          instruction: data.data.instruction,
          roleId: data.data.roleId,
          completedBy: data.data.completedBy,
          completedByName: data.data.completedByName,
          isCompleted: data.data.isCompleted,
          createdAt: new Date(),
          updatedAt: new Date(),
          complaint: {} as any,
        }),
      );

      // Act: Create multiple completions
      const completion1 = await service.markCompletion(1, 1, 123, 1, 5, 'Nguyễn Hữu Đăng', true);
      const completion2 = await service.markCompletion(1, 1, 123, 1, 5, 'Nguyễn Hữu Đăng', false);

      // Assert: Each completion should have unique ID and correct data
      expect(completion1.id).not.toBe(completion2.id);
      expect(completion1.isCompleted).toBe(true);
      expect(completion2.isCompleted).toBe(false);
      expect(completion1.instruction).toBe('Kiểm tra tiến độ tư vấn hiện tại');
      expect(completion2.instruction).toBe('Kiểm tra tiến độ tư vấn hiện tại');
    });
  });
});
