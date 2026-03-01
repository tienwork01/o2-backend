import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import {
  ApiTags, ApiOperation, ApiResponse,
} from '@nestjs/swagger';
import { AuthClaims, GetUser } from '@n-decorators';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { InstructionCompletionService } from './instruction-completion.service';
import { ToggleCompletionDto } from './dto/toggle-completion.dto';

@ApiTags('Complaint Service - Instruction Completions')
@Controller('/complaint/instruction-completions')
export class InstructionCompletionController {
  constructor(private readonly instructionCompletionService: InstructionCompletionService) {}

  @Get(':complaintId')
  // @Permissions([ComplaintServicePermission.GET_COMPLAINT_SERVICE_INSTRUCTION_COMPLETIONS])
  @AuthClaims()
  @ApiOperation({ summary: 'Get instruction completions by complaint' })
  @ApiResponse({ status: 200, description: 'Instruction completions retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Complaint not found' })
  async getCompletionsByComplaint(
  @GetUser() user: GetUserDto,
    @Param('complaintId', ParseIntPipe) complaintId: number,
  ) {
    return this.instructionCompletionService.getCompletionsByComplaint(
      complaintId,
      user.platformId,
    );
  }

  @Post(':instructionId/toggle')
  // @Permissions([ComplaintServicePermission.UPDATE_COMPLAINT_SERVICE_INSTRUCTION_COMPLETION])
  @AuthClaims()
  @ApiOperation({ summary: 'Toggle instruction completion status' })
  @ApiResponse({ status: 201, description: 'Instruction completion toggled successfully' })
  @ApiResponse({ status: 404, description: 'Instruction or complaint not found' })
  async toggleCompletion(
  @GetUser() user: GetUserDto,
    @Param('instructionId', ParseIntPipe) instructionId: number,
    @Body() toggleDto: ToggleCompletionDto,
    @Query('complaintId', ParseIntPipe) complaintId: number,
    @Query('roleId', ParseIntPipe) roleId: number,
  ) {
    const completion = await this.instructionCompletionService.toggleCompletion(
      user.platformId,
      instructionId,
      complaintId,
      roleId,
      user.id,
      user.name,
      toggleDto,
    );
    return {
      success: true,
      data: completion,
      message: 'Instruction completion toggled successfully',
    };
  }
}
