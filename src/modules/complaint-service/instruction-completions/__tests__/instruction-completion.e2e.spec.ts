import { Test, TestingModule } from '@nestjs/testing';
import { ValidationPipe } from '@nestjs/common';
import { InstructionCompletionController } from '../instruction-completion.controller';
import { InstructionCompletionService } from '../instruction-completion.service';
import { ToggleCompletionDto } from '../dto/toggle-completion.dto';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { APP_GUARD } from '@nestjs/core';

describe('InstructionCompletionController E2E Tests', () => {
  let app: TestingModule;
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

  beforeAll(async () => {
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
          provide: APP_GUARD,
          useValue: {
            canActivate: jest.fn(() => true),
          },
        },
      ],
    }).compile();

    app = module;
    controller = module.get<InstructionCompletionController>(InstructionCompletionController);
    service = module.get<InstructionCompletionService>(InstructionCompletionService);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('GET /complaint/instruction-completions/complaint/:complaintId', () => {
    it('should return completions for valid complaint ID', async () => {
      // Arrange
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

    it('should handle non-existent complaint ID', async () => {
      // Arrange
      const error = new Error('Complaint not found');
      jest.spyOn(service, 'getCompletionsByComplaint').mockRejectedValue(error);

      // Act & Assert
      await expect(controller.getCompletionsByComplaint(mockUser, 999)).rejects.toThrow(error);
    });

    it('should handle different platform IDs', async () => {
      // Arrange
      const userPlatform2 = { ...mockUser, platformId: 2 };
      const mockCompletions = { roles: [] };
      jest.spyOn(service, 'getCompletionsByComplaint').mockResolvedValue(mockCompletions);

      // Act
      const result = await controller.getCompletionsByComplaint(userPlatform2, 123);

      // Assert
      expect(result.success).toBe(true);
      expect(service.getCompletionsByComplaint).toHaveBeenCalledWith(123, 2);
    });
  });

  describe('POST /complaint/instruction-completions/:instructionId/toggle', () => {
    it('should toggle completion status successfully', async () => {
      // Arrange
      const toggleDto: ToggleCompletionDto = { isCompleted: true };
      const mockCompletion = {
        id: 11,
        platformId: 1,
        complaintId: 123,
        instructionId: 1,
        instruction: 'Kiểm tra tiến độ tư vấn hiện tại',
        roleId: 1,
        completedBy: 5,
        completedByName: 'Nguyễn Hữu Đăng',
        isCompleted: true,
        createdAt: new Date('2025-05-15T11:00:00.000Z'),
        updatedAt: new Date('2025-05-15T11:00:00.000Z'),
      };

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

    it('should handle toggle to false', async () => {
      // Arrange
      const toggleDto: ToggleCompletionDto = { isCompleted: false };
      const mockCompletion = {
        id: 12,
        platformId: 1,
        complaintId: 123,
        instructionId: 1,
        instruction: 'Kiểm tra tiến độ tư vấn hiện tại',
        roleId: 1,
        completedBy: 5,
        completedByName: 'Nguyễn Hữu Đăng',
        isCompleted: false,
        createdAt: new Date('2025-05-15T11:15:00.000Z'),
        updatedAt: new Date('2025-05-15T11:15:00.000Z'),
      };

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
      expect(result.data.isCompleted).toBe(false);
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

    it('should handle service errors gracefully', async () => {
      // Arrange
      const toggleDto: ToggleCompletionDto = { isCompleted: true };
      const error = new Error('Instruction not found');
      jest.spyOn(service, 'toggleCompletion').mockRejectedValue(error);

      // Act & Assert
      await expect(
        controller.toggleCompletion(mockUser, 999, toggleDto, 123, 1),
      ).rejects.toThrow(error);
    });

    it('should handle different instruction IDs', async () => {
      // Arrange
      const toggleDto: ToggleCompletionDto = { isCompleted: true };
      const mockCompletion = {
        id: 13,
        platformId: 1,
        complaintId: 123,
        instructionId: 2,
        instruction: 'Xác nhận thời gian dự kiến',
        roleId: 1,
        completedBy: 5,
        completedByName: 'Nguyễn Hữu Đăng',
        isCompleted: true,
        createdAt: new Date('2025-05-15T11:30:00.000Z'),
        updatedAt: new Date('2025-05-15T11:30:00.000Z'),
      };

      jest.spyOn(service, 'toggleCompletion').mockResolvedValue(mockCompletion);

      // Act
      const result = await controller.toggleCompletion(
        mockUser,
        2, // instructionId
        toggleDto,
        123, // complaintId
        1, // roleId
      );

      // Assert
      expect(result.data.instructionId).toBe(2);
      expect(service.toggleCompletion).toHaveBeenCalledWith(
        1, // platformId
        2, // instructionId
        123, // complaintId
        1, // roleId
        5, // completedBy
        'Nguyễn Hữu Đăng', // completedByName
        toggleDto,
      );
    });

    it('should handle different role IDs', async () => {
      // Arrange
      const toggleDto: ToggleCompletionDto = { isCompleted: true };
      const mockCompletion = {
        id: 14,
        platformId: 1,
        complaintId: 123,
        instructionId: 1,
        instruction: 'Kiểm tra tiến độ tư vấn hiện tại',
        roleId: 2,
        completedBy: 5,
        completedByName: 'Nguyễn Hữu Đăng',
        isCompleted: true,
        createdAt: new Date('2025-05-15T11:45:00.000Z'),
        updatedAt: new Date('2025-05-15T11:45:00.000Z'),
      };

      jest.spyOn(service, 'toggleCompletion').mockResolvedValue(mockCompletion);

      // Act
      const result = await controller.toggleCompletion(
        mockUser,
        1, // instructionId
        toggleDto,
        123, // complaintId
        2, // roleId
      );

      // Assert
      expect(result.data.roleId).toBe(2);
      expect(service.toggleCompletion).toHaveBeenCalledWith(
        1, // platformId
        1, // instructionId
        123, // complaintId
        2, // roleId
        5, // completedBy
        'Nguyễn Hữu Đăng', // completedByName
        toggleDto,
      );
    });
  });

  describe('Response Format Validation', () => {
    it('should return consistent response format for GET', async () => {
      // Arrange
      const mockCompletions = { roles: [] };
      jest.spyOn(service, 'getCompletionsByComplaint').mockResolvedValue(mockCompletions);

      // Act
      const result = await controller.getCompletionsByComplaint(mockUser, 123);

      // Assert
      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('message');
      expect(result.success).toBe(true);
      expect(result.message).toBe('Success');
    });

    it('should return consistent response format for POST', async () => {
      // Arrange
      const toggleDto: ToggleCompletionDto = { isCompleted: true };
      const mockCompletion = {
        id: 15,
        platformId: 1,
        complaintId: 123,
        instructionId: 1,
        instruction: 'Kiểm tra tiến độ tư vấn hiện tại',
        roleId: 1,
        completedBy: 5,
        completedByName: 'Nguyễn Hữu Đăng',
        isCompleted: true,
        createdAt: new Date('2025-05-15T12:00:00.000Z'),
        updatedAt: new Date('2025-05-15T12:00:00.000Z'),
      };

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
      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('message');
      expect(result.success).toBe(true);
      expect(result.message).toBe('Instruction completion toggled successfully');
    });
  });
});
