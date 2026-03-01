import { Injectable } from '@nestjs/common';
import { ComplaintServiceInstruction } from '@prisma/client';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { InstructionRepository } from './instruction.repository';
import { CreateInstructionDto } from './dto/create-instruction.dto';
import { UpdateInstructionDto } from './dto/update-instruction.dto';
import { FilterInstructionDto } from './dto/filter-instruction.dto';
import { ReorderInstructionsDto } from './dto/reorder-instructions.dto';

@Injectable()
export class InstructionService {
  constructor(private readonly instructionRepository: InstructionRepository) {}

  async create(platformId: number, createInstructionDto: CreateInstructionDto): Promise<ComplaintServiceInstruction> {
    // Use roleId if provided, otherwise use titleId
    const titleId = createInstructionDto.roleId || createInstructionDto.titleId;

    // // Check if instruction already exists for this combination
    // const existingInstruction = await this.instructionRepository.findByBranchTitleTopic(
    //   platformId,
    //   createInstructionDto.branchId,
    //   titleId,
    //   createInstructionDto.topicId,
    // );

    // if (existingInstruction) throw new BaseException(Errors.COMPLAINT.INSTRUCTION_ALREADY_EXISTS);

    return this.instructionRepository.create({
      platformId,
      branchId: createInstructionDto.branchId,
      titleId,
      topicId: createInstructionDto.topicId,
      instruction: createInstructionDto.instruction,
      index: createInstructionDto.index ?? 0,
      isActive: createInstructionDto.isActive ?? true,
    });
  }

  async findAll(platformId: number, filterInstructionDto: FilterInstructionDto): Promise<{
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
    return this.instructionRepository.findManyGroupedByTopic({
      platformId,
      branchId: filterInstructionDto.branchId,
      topicIds: filterInstructionDto.topicIds,
      roleId: filterInstructionDto.roleId,
      isActive: filterInstructionDto.isActive,
      search: filterInstructionDto.search,
    });
  }

  async findOne(id: number, platformId: number): Promise<ComplaintServiceInstruction> {
    const instruction = await this.instructionRepository.findById(id, platformId);

    if (!instruction) throw new BaseException(Errors.COMPLAINT.INSTRUCTION_NOT_FOUND);

    return instruction;
  }

  async update(
    id: number,
    platformId: number,
    updateInstructionDto: UpdateInstructionDto,
  ): Promise<ComplaintServiceInstruction> {
    const existingInstruction = await this.instructionRepository.findById(id, platformId);

    if (!existingInstruction) throw new BaseException(Errors.COMPLAINT.INSTRUCTION_NOT_FOUND);

    // Use roleId if provided, otherwise use titleId
    const titleId = updateInstructionDto.roleId || updateInstructionDto.titleId;

    // If updating branch, title, or topic, check for conflicts
    // if (updateInstructionDto.branchId || titleId || updateInstructionDto.topicId) {
    //   const branchId = updateInstructionDto.branchId ?? existingInstruction.branchId;
    //   const finalTitleId = titleId ?? existingInstruction.titleId;
    //   const topicId = updateInstructionDto.topicId ?? existingInstruction.topicId;

    //   // const conflictingInstruction = await this.instructionRepository.findByBranchTitleTopic(
    //   //   platformId,
    //   //   branchId,
    //   //   finalTitleId,
    //   //   topicId,
    //   // );

    //   // if (conflictingInstruction && conflictingInstruction.id !== id) throw new BaseException(Errors.COMPLAINT.INSTRUCTION_ALREADY_EXISTS);
    // }

    // Prepare update data
    const updateData: any = { ...updateInstructionDto };
    if (titleId) {
      updateData.titleId = titleId;
    }
    delete updateData.roleId; // Remove roleId as it's just an alias

    return this.instructionRepository.update(id, platformId, updateData);
  }

  async remove(id: number, platformId: number): Promise<ComplaintServiceInstruction> {
    const existingInstruction = await this.instructionRepository.findById(id, platformId);

    if (!existingInstruction) throw new BaseException(Errors.COMPLAINT.INSTRUCTION_NOT_FOUND);

    return this.instructionRepository.delete(id, platformId);
  }

  async getByBranchTitleTopic(
    platformId: number,
    branchId: number,
    titleId: number,
    topicId: number,
  ): Promise<ComplaintServiceInstruction | null> {
    return this.instructionRepository.findByBranchTitleTopic(platformId, branchId, titleId, topicId);
  }

  async reorderInstructions(
    platformId: number,
    body: ReorderInstructionsDto,
  ): Promise<{ success: boolean; message: string }> {
    const { instructionOrders } = body;

    // Update each instruction with its new index
    const updatePromises = instructionOrders.map(({ instructionId, index }) =>
      this.instructionRepository.update(instructionId, platformId, { index }));

    await Promise.all(updatePromises);

    return {
      success: true,
      message: 'Instructions reordered successfully',
    };
  }
}
