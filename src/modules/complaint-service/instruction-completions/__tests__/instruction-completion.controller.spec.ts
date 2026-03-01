import { Test, TestingModule } from '@nestjs/testing';
import { InstructionCompletionController } from '../instruction-completion.controller';
import { InstructionCompletionService } from '../instruction-completion.service';
import { ToggleCompletionDto } from '../dto/toggle-completion.dto';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Reflector } from '@nestjs/core';
import { CACHE_MANAGER } from '@nestjs/cache-manager';

describe('InstructionCompletionController', () => {
  let controller: InstructionCompletionController;
  let service: InstructionCompletionService;

  const mockUser: GetUserDto = {
    id: 5,
    name: 'Nguyễn Hữu Đăng',
    platformId: 1,
    phone: '0123456789',
    branchIds: [1],
    avatarUrl: '',
    titleIds: [1],
    roleIds: [1],
  };

  const mockCompletions = {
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

  const mockCompletion = {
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
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [InstructionCompletionController],
      providers: [
        {
          provide: InstructionCompletionService,
          useValue: {
            getCompletionsByComplaint: jest.fn(),
            toggleCompletion: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            verify: jest.fn(),
            sign: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn(),
          },
        },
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
        {
          provide: Reflector,
          useValue: {
            getAllAndOverride: jest.fn(),
            getAllAndMerge: jest.fn(),
          },
        },
        {
          provide: CACHE_MANAGER,
          useValue: {
            get: jest.fn(),
            set: jest.fn(),
            del: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<InstructionCompletionController>(InstructionCompletionController);
    service = module.get<InstructionCompletionService>(InstructionCompletionService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getCompletionsByComplaint', () => {
    it('should return completions for a complaint', async () => {
      // Arrange
      jest.spyOn(service, 'getCompletionsByComplaint').mockResolvedValue(mockCompletions);

      // Act
      const result = await controller.getCompletionsByComplaint(mockUser, 123);

      // Assert
      expect(result).toEqual({
        success: true,
        data: mockCompletions,
        message: 'Success',
      });
      expect(service.getCompletionsByComplaint).toHaveBeenCalledWith(123, 1);
    });

    it('should handle service errors', async () => {
      // Arrange
      const error = new Error('Service error');
      jest.spyOn(service, 'getCompletionsByComplaint').mockRejectedValue(error);

      // Act & Assert
      await expect(controller.getCompletionsByComplaint(mockUser, 123)).rejects.toThrow(error);
    });
  });

  describe('toggleCompletion', () => {
    it('should toggle completion status successfully', async () => {
      // Arrange
      const toggleDto: ToggleCompletionDto = { isCompleted: false };
      jest.spyOn(service, 'toggleCompletion').mockResolvedValue(mockCompletion);

      // Act
      const result = await controller.toggleCompletion(
        mockUser,
        1, // instructionId
        toggleDto,
        123, // complaintId
        1, // roleId
      );

      // Assert
      expect(result).toEqual({
        success: true,
        data: mockCompletion,
        message: 'Instruction completion toggled successfully',
      });
      expect(service.toggleCompletion).toHaveBeenCalledWith(
        1, // platformId
        1, // instructionId
        123, // complaintId
        1, // roleId
        5, // completedBy
        'Nguyễn Hữu Đăng', // completedByName
        toggleDto,
      );
    });

    it('should handle service errors', async () => {
      // Arrange
      const toggleDto: ToggleCompletionDto = { isCompleted: true };
      const error = new Error('Service error');
      jest.spyOn(service, 'toggleCompletion').mockRejectedValue(error);

      // Act & Assert
      await expect(
        controller.toggleCompletion(mockUser, 1, toggleDto, 123, 1),
      ).rejects.toThrow(error);
    });

    it('should handle different completion states', async () => {
      // Arrange
      const toggleDtoTrue: ToggleCompletionDto = { isCompleted: true };
      const toggleDtoFalse: ToggleCompletionDto = { isCompleted: false };
      jest.spyOn(service, 'toggleCompletion').mockResolvedValue(mockCompletion);

      // Act
      await controller.toggleCompletion(mockUser, 1, toggleDtoTrue, 123, 1);
      await controller.toggleCompletion(mockUser, 1, toggleDtoFalse, 123, 1);

      // Assert
      expect(service.toggleCompletion).toHaveBeenCalledTimes(2);
      expect(service.toggleCompletion).toHaveBeenNthCalledWith(
        1,
        1,
        1,
        123,
        1,
        5,
        'Nguyễn Hữu Đăng',
        toggleDtoTrue,
      );
      expect(service.toggleCompletion).toHaveBeenNthCalledWith(
        2,
        1,
        1,
        123,
        1,
        5,
        'Nguyễn Hữu Đăng',
        toggleDtoFalse,
      );
    });
  });

  describe('parameter validation', () => {
    it('should handle different complaint IDs', async () => {
      // Arrange
      jest.spyOn(service, 'getCompletionsByComplaint').mockResolvedValue(mockCompletions);

      // Act
      await controller.getCompletionsByComplaint(mockUser, 123);
      await controller.getCompletionsByComplaint(mockUser, 456);

      // Assert
      expect(service.getCompletionsByComplaint).toHaveBeenCalledWith(123, 1);
      expect(service.getCompletionsByComplaint).toHaveBeenCalledWith(456, 1);
    });

    it('should handle different instruction IDs', async () => {
      // Arrange
      const toggleDto: ToggleCompletionDto = { isCompleted: true };
      jest.spyOn(service, 'toggleCompletion').mockResolvedValue(mockCompletion);

      // Act
      await controller.toggleCompletion(mockUser, 1, toggleDto, 123, 1);
      await controller.toggleCompletion(mockUser, 2, toggleDto, 123, 1);

      // Assert
      expect(service.toggleCompletion).toHaveBeenCalledWith(1, 1, 123, 1, 5, 'Nguyễn Hữu Đăng', toggleDto);
      expect(service.toggleCompletion).toHaveBeenCalledWith(1, 2, 123, 1, 5, 'Nguyễn Hữu Đăng', toggleDto);
    });

    it('should handle different role IDs', async () => {
      // Arrange
      const toggleDto: ToggleCompletionDto = { isCompleted: true };
      jest.spyOn(service, 'toggleCompletion').mockResolvedValue(mockCompletion);

      // Act
      await controller.toggleCompletion(mockUser, 1, toggleDto, 123, 1);
      await controller.toggleCompletion(mockUser, 1, toggleDto, 123, 2);

      // Assert
      expect(service.toggleCompletion).toHaveBeenCalledWith(1, 1, 123, 1, 5, 'Nguyễn Hữu Đăng', toggleDto);
      expect(service.toggleCompletion).toHaveBeenCalledWith(1, 1, 123, 2, 5, 'Nguyễn Hữu Đăng', toggleDto);
    });
  });
});
