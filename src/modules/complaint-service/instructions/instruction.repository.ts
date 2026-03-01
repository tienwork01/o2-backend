import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { ComplaintServiceInstruction } from '@prisma/client';
import { allRecordsCondition } from '@n-utils/common.util';
import { CreateInstructionParams } from './dto/create-instruction.dto';
import { UpdateInstructionParams } from './dto/update-instruction.dto';
import { FilterInstructionParams } from './dto/filter-instruction.dto';

@Injectable()
export class InstructionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(params: CreateInstructionParams): Promise<ComplaintServiceInstruction> {
    return this.prisma.complaintServiceInstruction.create({
      data: {
        platformId: params.platformId,
        branchId: params.branchId,
        titleId: params.titleId,
        topicId: params.topicId,
        instruction: params.instruction,
        isActive: params.isActive ?? true,
      },
      include: {
        branch: true,
        title: true,
        topic: true,
      },
    });
  }

  async findById(id: number, platformId: number): Promise<ComplaintServiceInstruction | null> {
    return this.prisma.complaintServiceInstruction.findFirst({
      where: {
        id,
        platformId,
        ...allRecordsCondition,
      },
      include: {
        branch: true,
        title: true,
        topic: true,
      },
    });
  }

  async findManyGroupedByTopic(params: FilterInstructionParams): Promise<{
    topics: Array<{
      id: number;
      title: string;
      roles: Array<{
        id: number;
        name: string;
        instructions: Array<{
          id: number;
          description: string;
          isActive: boolean;
          index: number;
        }>;
      }>;
    }>;
  }> {
    const {
      platformId, branchId, topicIds, roleId, isActive, search,
    } = params;

    // Build "where" object more concisely
    const topicFilter = (Array.isArray(topicIds) && topicIds.length > 0)
      ? { topicId: { in: topicIds } }
      : {};

    const where: any = {
      platformId,
      ...(branchId && { branchId }),
      // Prefer topicIds when provided; fallback to topicId
      ...topicFilter,
      ...(roleId && { titleId: roleId }),
      ...(isActive !== undefined ? { isActive } : allRecordsCondition),
      ...(search && {
        instruction: {
          contains: search,
          mode: 'insensitive',
        },
      }),
    };

    const instructions = await this.prisma.complaintServiceInstruction.findMany({
      where,
      orderBy: [
        { topicId: 'asc' },
        { titleId: 'asc' },
        // cast to any until Prisma client is regenerated with the new `index` field
        ({ index: 'asc' } as any),
      ],
      include: {
        branch: true,
        title: true,
        topic: true,
      },
    });

    // Group instructions by topic and role
    const topicMap = new Map<number, {
      id: number;
      title: string;
      roles: Map<number, {
        id: number;
        name: string;
        instructions: Array<{
          id: number;
          description: string;
          isActive: boolean;
          index: number;
        }>;
      }>;
    }>();

    instructions.forEach((instruction) => {
      const instructionTopicId = instruction.topicId;
      const instructionRoleId = instruction.titleId;

      // Initialize topic if not exists
      if (!topicMap.has(instructionTopicId)) {
        topicMap.set(instructionTopicId, {
          id: instructionTopicId,
          title: instruction.topic.name,
          roles: new Map(),
        });
      }

      const topic = topicMap.get(instructionTopicId)!;

      // Initialize role if not exists
      if (!topic.roles.has(instructionRoleId)) {
        topic.roles.set(instructionRoleId, {
          id: instructionRoleId,
          name: instruction.title.name,
          instructions: [],
        });
      }

      const role = topic.roles.get(instructionRoleId)!;

      // Add instruction to role
      role.instructions.push({
        id: instruction.id,
        description: instruction.instruction,
        isActive: instruction.isActive,
        index: instruction.index,
      });
    });

    // Convert maps to arrays
    const topics = Array.from(topicMap.values()).map((topic) => ({
      ...topic,
      roles: Array.from(topic.roles.values()),
    }));

    return { topics };
  }

  async update(id: number, platformId: number, params: UpdateInstructionParams): Promise<ComplaintServiceInstruction> {
    return this.prisma.complaintServiceInstruction.update({
      where: {
        id,
        platformId,
      },
      data: {
        ...params,
        updatedAt: new Date(),
      },
      include: {
        branch: true,
        title: true,
        topic: true,
      },
    });
  }

  async delete(id: number, platformId: number): Promise<ComplaintServiceInstruction> {
    return this.prisma.complaintServiceInstruction.update({
      where: {
        id,
        platformId,
      },
      data: {
        isActive: false,
        updatedAt: new Date(),
      },
    });
  }

  async findByBranchTitleTopic(
    platformId: number,
    branchId: number,
    titleId: number,
    topicId: number,
  ): Promise<ComplaintServiceInstruction | null> {
    return this.prisma.complaintServiceInstruction.findFirst({
      where: {
        platformId,
        branchId,
        titleId,
        topicId,
        isActive: true,
      },
      include: {
        branch: true,
        title: true,
        topic: true,
      },
    });
  }
}
