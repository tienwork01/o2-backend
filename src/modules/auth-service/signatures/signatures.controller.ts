import { AuthClaims, GetUser } from '@n-decorators';
import {
  Body,
  Controller, Get, Param, Patch, Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ApiConsumes, ApiTags } from '@nestjs/swagger';

import { FileInterceptor } from '@nestjs/platform-express';
import { GetUserDto } from '@n-dtos';
import { SignaturesService } from './signatures.service';
import { UploadSignatureDto } from './dtos/upload-signature.dto';
import { UpdateSignatureStatusDto } from './dtos/update-signature-status.dto';
import 'multer';
import { Express } from 'express';

@Controller('signatures')
@ApiTags('Signatures')
export class SignaturesController {
  constructor(
    private readonly signaturesService: SignaturesService,
  ) { }

  @Post('')
  @UseInterceptors(FileInterceptor('file')) // Handle file uploads using NestJS's FileInterceptor
  @AuthClaims()
  @ApiConsumes('multipart/form-data')
  @AuthClaims()
  public async upload(
  @UploadedFile() file: Express.Multer.File, // Use Multer's File type
    @Body() body: UploadSignatureDto,
    @GetUser() user: GetUserDto,
  ) {
    const { platformId } = user;
    return this.signaturesService.upload(platformId, user.id, file.buffer, body);
  }

  @Get()
  @AuthClaims()
  public async getList(
  @GetUser() user: GetUserDto,
  ) {
    const { platformId } = user;
    return this.signaturesService.getSignatures(platformId, user.id);
  }

  @Patch(':id/status')
  @AuthClaims()
  public async updateStatus(
  @Param('id') id: number,
    @Body() body: UpdateSignatureStatusDto,
    @GetUser() user: GetUserDto,
  ) {
    const { platformId, id: userId } = user;
    return this.signaturesService.updateStatus(platformId, userId, id, body.isActive);
  }
}
