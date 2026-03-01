import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { ComplaintServiceInstructionCompletion } from '@prisma/client';
import { CreateInstructionCompletionParams } from './dto/create-instruction-completion.dto';

@Injectable()
export class InstructionCompletionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(params: CreateInstructionCompletionParams): Promise<ComplaintServiceInstructionCompletion> {
    return this.prisma.complaintServiceInstructionCompletion.create({
      data: {
        platformId: params.platformId,
        complaintId: params.complaintId,
        instructionId: params.instructionId,
        instruction: params.instruction,
        roleId: params.roleId,
        completedBy: params.completedBy,
        completedByName: params.completedByName,
        isCompleted: params.isCompleted,
      },
    });
  }

  async findByComplaint(complaintId: number, platformId: number): Promise<{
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
    const completions = await this.prisma.complaintServiceInstructionCompletion.findMany({
      where: {
        complaintId,
        platformId,
      },
      orderBy: [
        { roleId: 'asc' },
        { instructionId: 'asc' },
        { createdAt: 'desc' },
      ],
    });

    // Group completions by role and instruction
    const roleMap = new Map<number, {
      roleId: number;
      roleName: string;
      instructions: Map<number, {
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
    }>();

    completions.forEach((completion) => {
      const roleId = completion.roleId;
      const instructionId = completion.instructionId;

      // Initialize role if not exists
      if (!roleMap.has(roleId)) {
        roleMap.set(roleId, {
          roleId,
          roleName: `Role ${roleId}`, // This will be populated from category service
          instructions: new Map(),
        });
      }

      const role = roleMap.get(roleId)!;

      // Initialize instruction if not exists
      if (!role.instructions.has(instructionId)) {
        role.instructions.set(instructionId, {
          instructionId,
          instruction: completion.instruction,
          completions: [],
          latestStatus: completion.isCompleted,
          lastUpdated: completion.createdAt,
          lastUpdatedBy: completion.completedByName,
        });
      }

      const instruction = role.instructions.get(instructionId)!;

      // Add completion to instruction
      instruction.completions.push({
        id: completion.id,
        isCompleted: completion.isCompleted,
        completedBy: completion.completedBy,
        completedByName: completion.completedByName,
        createdAt: completion.createdAt,
      });

      // Update latest status if this is the most recent completion
      if (completion.createdAt > instruction.lastUpdated) {
        instruction.latestStatus = completion.isCompleted;
        instruction.lastUpdated = completion.createdAt;
        instruction.lastUpdatedBy = completion.completedByName;
      }
    });

    // Convert maps to arrays
    const roles = Array.from(roleMap.values()).map((role) => ({
      ...role,
      instructions: Array.from(role.instructions.values()),
    }));

    return { roles };
  }

  async findLatestByInstructionAndComplaint(
    instructionId: number,
    complaintId: number,
    platformId: number,
  ): Promise<ComplaintServiceInstructionCompletion | null> {
    return this.prisma.complaintServiceInstructionCompletion.findFirst({
      where: {
        instructionId,
        complaintId,
        platformId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findById(id: number, platformId: number): Promise<ComplaintServiceInstructionCompletion | null> {
    return this.prisma.complaintServiceInstructionCompletion.findFirst({
      where: {
        id,
        platformId,
      },
    });
  }
}

