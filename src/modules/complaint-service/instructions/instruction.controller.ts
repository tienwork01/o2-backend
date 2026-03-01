import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos/get-user.dto';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation, ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CreateInstructionDto } from './dto/create-instruction.dto';
import { FilterInstructionDto } from './dto/filter-instruction.dto';
import { ReorderInstructionsDto } from './dto/reorder-instructions.dto';
import { UpdateInstructionDto } from './dto/update-instruction.dto';
import { InstructionService } from './instruction.service';

@Controller('complaint/instructions')
@ApiTags('Complaint Service - Instructions')
@ApiBearerAuth()
export class InstructionController {
  constructor(private readonly instructionService: InstructionService) {}

  @Post()
  @Permissions([Permission.CREATE_COMPLAINT_INSTRUCTION])
  @AuthClaims()
  @ApiOperation({ summary: 'Create a new instruction' })
  @ApiResponse({ status: 201, description: 'Instruction created successfully' })
  @ApiResponse({ status: 409, description: 'Instruction already exists for this combination' })
  async create(
  @GetUser() user: GetUserDto,
    @Body() createInstructionDto: CreateInstructionDto,
  ) {
    const instruction = await this.instructionService.create(user.platformId, createInstructionDto);
    return {
      success: true,
      data: instruction,
      message: 'Instruction created successfully',
    };
  }

  @Get()
  @Permissions([Permission.GET_COMPLAINT_INSTRUCTIONS])
  @AuthClaims()
  @ApiOperation({ summary: 'Get all instructions grouped by topic and role' })
  @ApiResponse({ status: 200, description: 'Instructions retrieved successfully' })
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() filterInstructionDto: FilterInstructionDto,
  ) {
    return this.instructionService.findAll(user.platformId, filterInstructionDto);
  }

  @Get(':id')
  @Permissions([Permission.GET_COMPLAINT_INSTRUCTIONS])
  @AuthClaims()
  @ApiOperation({ summary: 'Get instruction by ID' })
  @ApiResponse({ status: 200, description: 'Instruction retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Instruction not found' })
  async findOne(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const instruction = await this.instructionService.findOne(id, user.platformId);
    return {
      success: true,
      data: instruction,
      message: 'Success',
    };
  }

  @Patch('reorder')
  @Permissions([Permission.UPDATE_COMPLAINT_INSTRUCTION])
  @AuthClaims()
  @ApiOperation({ summary: 'Reorder instructions in a role' })
  @ApiResponse({ status: 200, description: 'Instructions reordered successfully' })
  async reorderInstructions(
  @GetUser() user: GetUserDto,
    @Body() body: ReorderInstructionsDto,
  ) {
    const result = await this.instructionService.reorderInstructions(user.platformId, body);
    return result;
  }

  @Patch(':id/status')
  @Permissions([Permission.UPDATE_COMPLAINT_INSTRUCTION])
  @AuthClaims()
  @ApiOperation({ summary: 'Toggle instruction status' })
  @ApiResponse({ status: 200, description: 'Instruction status updated successfully' })
  @ApiResponse({ status: 404, description: 'Instruction not found' })
  async toggleStatus(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { isActive: boolean },
  ) {
    const instruction = await this.instructionService.update(id, user.platformId, { isActive: body.isActive });
    return {
      success: true,
      data: instruction,
      message: 'Instruction status updated successfully',
    };
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_COMPLAINT_INSTRUCTION])
  @AuthClaims()
  @ApiOperation({ summary: 'Update instruction by ID' })
  @ApiResponse({ status: 200, description: 'Instruction updated successfully' })
  @ApiResponse({ status: 404, description: 'Instruction not found' })
  @ApiResponse({ status: 409, description: 'Instruction already exists for this combination' })
  async update(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateInstructionDto: UpdateInstructionDto,
  ) {
    const instruction = await this.instructionService.update(id, user.platformId, updateInstructionDto);
    return {
      success: true,
      data: instruction,
      message: 'Instruction updated successfully',
    };
  }

  @Delete(':id')
  @Permissions([Permission.UPDATE_COMPLAINT_INSTRUCTION])
  @AuthClaims()
  @ApiOperation({ summary: 'Delete instruction by ID' })
  @ApiResponse({ status: 200, description: 'Instruction deleted successfully' })
  @ApiResponse({ status: 404, description: 'Instruction not found' })
  async remove(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const instruction = await this.instructionService.remove(id, user.platformId);
    return {
      success: true,
      data: instruction,
      message: 'Instruction deleted successfully',
    };
  }

  @Get('lookup/branch/:branchId/title/:titleId/topic/:topicId')
  @Permissions([Permission.GET_COMPLAINT_INSTRUCTIONS])
  @AuthClaims()
  @ApiOperation({ summary: 'Get instruction by branch, title, and topic' })
  @ApiResponse({ status: 200, description: 'Instruction retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Instruction not found' })
  async findByBranchTitleTopic(
  @GetUser() user: GetUserDto,
    @Param('branchId', ParseIntPipe) branchId: number,
    @Param('titleId', ParseIntPipe) titleId: number,
    @Param('topicId', ParseIntPipe) topicId: number,
  ) {
    const instruction = await this.instructionService.getByBranchTitleTopic(user.platformId, branchId, titleId, topicId);
    return {
      success: true,
      data: instruction,
      message: 'Success',
    };
  }
}
