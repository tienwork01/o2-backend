import { Test, TestingModule } from '@nestjs/testing';
import { InstructionCompletionRepository } from '../instruction-completion.repository';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { CreateInstructionCompletionParams } from '../dto/create-instruction-completion.dto';

describe('InstructionCompletionRepository', () => {
  let repository: InstructionCompletionRepository;
  let prisma: PrismaService;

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
      instructionId: 1,
      instruction: 'Kiểm tra tiến độ tư vấn hiện tại',
      roleId: 1,
      completedBy: 5,
      completedByName: 'Nguyễn Hữu Đăng',
      isCompleted: false,
      createdAt: new Date('2025-05-15T11:00:00.000Z'),
      updatedAt: new Date('2025-05-15T11:00:00.000Z'),
    },
    {
      id: 12,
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

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InstructionCompletionRepository,
        {
          provide: PrismaService,
          useValue: {
            complaintServiceInstructionCompletion: {
              create: jest.fn(),
              findMany: jest.fn(),
              findFirst: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    repository = module.get<InstructionCompletionRepository>(InstructionCompletionRepository);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });

  describe('create', () => {
    it('should create completion record successfully', async () => {
      // Arrange
      const params: CreateInstructionCompletionParams = {
        platformId: 1,
        complaintId: 123,
        instructionId: 1,
        instruction: 'Kiểm tra tiến độ tư vấn hiện tại',
        roleId: 1,
        completedBy: 5,
        completedByName: 'Nguyễn Hữu Đăng',
        isCompleted: true,
      };
      jest.spyOn(prisma.complaintServiceInstructionCompletion, 'create').mockResolvedValue(mockCompletion);

      // Act
      const result = await repository.create(params);

      // Assert
      expect(result).toEqual(mockCompletion);
      expect(prisma.complaintServiceInstructionCompletion.create).toHaveBeenCalledWith({
        data: {
          platformId: 1,
          complaintId: 123,
          instructionId: 1,
          instruction: 'Kiểm tra tiến độ tư vấn hiện tại',
          roleId: 1,
          completedBy: 5,
          completedByName: 'Nguyễn Hữu Đăng',
          isCompleted: true,
        },
      });
    });
  });

  describe('findByComplaint', () => {
    it('should return completions grouped by role and instruction', async () => {
      // Arrange
      jest.spyOn(prisma.complaintServiceInstructionCompletion, 'findMany').mockResolvedValue(mockCompletions);

      // Act
      const result = await repository.findByComplaint(123, 1);

      // Assert
      expect(result).toEqual({
        roles: [
          {
            roleId: 1,
            roleName: 'Role 1',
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
                  {
                    id: 11,
                    isCompleted: false,
                    completedBy: 5,
                    completedByName: 'Nguyễn Hữu Đăng',
                    createdAt: new Date('2025-05-15T11:00:00.000Z'),
                  },
                ],
                latestStatus: false,
                lastUpdated: new Date('2025-05-15T11:00:00.000Z'),
                lastUpdatedBy: 'Nguyễn Hữu Đăng',
              },
            ],
          },
          {
            roleId: 2,
            roleName: 'Role 2',
            instructions: [
              {
                instructionId: 2,
                instruction: 'Xác nhận thời gian dự kiến',
                completions: [
                  {
                    id: 12,
                    isCompleted: true,
                    completedBy: 7,
                    completedByName: 'Trần Văn Nam',
                    createdAt: new Date('2025-05-15T09:30:00.000Z'),
                  },
                ],
                latestStatus: true,
                lastUpdated: new Date('2025-05-15T09:30:00.000Z'),
                lastUpdatedBy: 'Trần Văn Nam',
              },
            ],
          },
        ],
      });

      expect(prisma.complaintServiceInstructionCompletion.findMany).toHaveBeenCalledWith({
        where: {
          complaintId: 123,
          platformId: 1,
        },
        orderBy: [
          { roleId: 'asc' },
          { instructionId: 'asc' },
          { createdAt: 'desc' },
        ],
      });
    });

    it('should handle empty completions', async () => {
      // Arrange
      jest.spyOn(prisma.complaintServiceInstructionCompletion, 'findMany').mockResolvedValue([]);

      // Act
      const result = await repository.findByComplaint(123, 1);

      // Assert
      expect(result).toEqual({ roles: [] });
    });
  });

  describe('findLatestByInstructionAndComplaint', () => {
    it('should return latest completion for instruction and complaint', async () => {
      // Arrange
      jest.spyOn(prisma.complaintServiceInstructionCompletion, 'findFirst').mockResolvedValue(mockCompletion);

      // Act
      const result = await repository.findLatestByInstructionAndComplaint(1, 123, 1);

      // Assert
      expect(result).toEqual(mockCompletion);
      expect(prisma.complaintServiceInstructionCompletion.findFirst).toHaveBeenCalledWith({
        where: {
          instructionId: 1,
          complaintId: 123,
          platformId: 1,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    });

    it('should return null when no completion found', async () => {
      // Arrange
      jest.spyOn(prisma.complaintServiceInstructionCompletion, 'findFirst').mockResolvedValue(null);

      // Act
      const result = await repository.findLatestByInstructionAndComplaint(1, 123, 1);

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('findById', () => {
    it('should return completion by id', async () => {
      // Arrange
      jest.spyOn(prisma.complaintServiceInstructionCompletion, 'findFirst').mockResolvedValue(mockCompletion);

      // Act
      const result = await repository.findById(10, 1);

      // Assert
      expect(result).toEqual(mockCompletion);
      expect(prisma.complaintServiceInstructionCompletion.findFirst).toHaveBeenCalledWith({
        where: {
          id: 10,
          platformId: 1,
        },
      });
    });

    it('should return null when completion not found', async () => {
      // Arrange
      jest.spyOn(prisma.complaintServiceInstructionCompletion, 'findFirst').mockResolvedValue(null);

      // Act
      const result = await repository.findById(10, 1);

      // Assert
      expect(result).toBeNull();
    });
  });
});

