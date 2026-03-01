import { Injectable } from '@nestjs/common';
import { ComplaintServiceInstructionCompletion } from '@prisma/client';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { InstructionCompletionRepository } from './instruction-completion.repository';
import { ToggleCompletionDto } from './dto/toggle-completion.dto';

@Injectable()
export class InstructionCompletionService {
  constructor(
    private readonly instructionCompletionRepository: InstructionCompletionRepository,
    private readonly prisma: PrismaService,
  ) {}

  async markCompletion(
    platformId: number,
    instructionId: number,
    complaintId: number,
    roleId: number,
    completedBy: number,
    completedByName: string,
    isCompleted: boolean,
  ): Promise<ComplaintServiceInstructionCompletion> {
    // Get instruction details to copy content for history
    const instruction = await this.getInstructionById(instructionId, platformId);
    if (!instruction) {
      throw new BaseException(Errors.COMPLAINT.INSTRUCTION_NOT_FOUND);
    }

    // Verify complaint exists
    const complaint = await this.getComplaintById(complaintId, platformId);
    if (!complaint) {
      throw new BaseException(Errors.COMPLAINT.COMPLAINT_NOT_FOUND);
    }

    return this.instructionCompletionRepository.create({
      platformId,
      complaintId,
      instructionId,
      instruction: instruction.instruction,
      roleId,
      completedBy,
      completedByName,
      isCompleted,
    });
  }

  async getCompletionsByComplaint(
    complaintId: number,
    platformId: number,
  ): Promise<{
      roles: Array<{
        roleId: number;
        roleName: string;
        instructions: Array<{
          instructionId: number;
          instruction: string;
          completions: Array<{
            id: number;
            isCompleted: boolean;
            completedBy: number;
            completedByName: string;
            createdAt: Date;
          }>;
          latestStatus: boolean;
          lastUpdated: Date;
          lastUpdatedBy: string;
        }>;
      }>;
    }> {
    // Verify complaint exists
    const complaint = await this.getComplaintById(complaintId, platformId);
    if (!complaint) {
      throw new BaseException(Errors.COMPLAINT.COMPLAINT_NOT_FOUND);
    }

    const result = await this.instructionCompletionRepository.findByComplaint(complaintId, platformId);

    // Enhance role names by fetching from category service
    const enhancedResult = {
      roles: await Promise.all(
        result.roles.map(async (role) => ({
          ...role,
          roleName: await this.getRoleName(role.roleId, platformId),
        })),
      ),
    };

    return enhancedResult;
  }

  async toggleCompletion(
    platformId: number,
    instructionId: number,
    complaintId: number,
    roleId: number,
    completedBy: number,
    completedByName: string,
    toggleDto: ToggleCompletionDto,
  ): Promise<ComplaintServiceInstructionCompletion> {
    return this.markCompletion(
      platformId,
      instructionId,
      complaintId,
      roleId,
      completedBy,
      completedByName,
      toggleDto.isCompleted,
    );
  }

  private async getInstructionById(instructionId: number, platformId: number): Promise<any> {
    return this.prisma.complaintServiceInstruction.findFirst({
      where: {
        id: instructionId,
        platformId,
        isActive: true,
      },
    });
  }

  private async getComplaintById(complaintId: number, platformId: number): Promise<any> {
    return this.prisma.complaintServiceComplaint.findFirst({
      where: {
        id: complaintId,
        platformId,
        isActive: true,
      },
    });
  }

  private async getRoleName(roleId: number, platformId: number): Promise<string> {
    const role = await this.prisma.complaintServiceCategory.findFirst({
      where: {
        id: roleId,
        platformId,
        isActive: true,
      },
    });

    return role?.name || `Role ${roleId}`;
  }
}
