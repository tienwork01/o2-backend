import {
  Controller,
  Post,
  UploadedFile,
  Query,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBody, ApiConsumes, ApiQuery, ApiTags,
} from '@nestjs/swagger';
import { AuthClaims, AuthMobileToken } from '@n-decorators';
import { UploadFileServiceAbstract } from './upload-service.abstract';
import 'multer';
import { Express } from 'express';

@ApiTags('Upload')
@Controller('upload')
export class UploadController {
  constructor(private readonly uploadFileService: UploadFileServiceAbstract) {}

  @Post('upload-file')
  @UseInterceptors(FileInterceptor('file')) // Handle file uploads using NestJS's FileInterceptor
  @AuthClaims()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiQuery({
    name: 'path',
    required: false,
    description: 'Optional path where the file will be stored',
  })
  @ApiQuery({
    name: 'fileName',
    required: false,
    description: 'Optional custom file name',
  })
  public async uploadFile(
  @UploadedFile() file: Express.Multer.File, // Use Multer's File type
    @Query('path') path?: string,
    @Query('fileName') fileName?: string,
  ) {
    return this.uploadFileService.uploadFileToPublicBucket(
      {
        file,
        path: path || 'media',
        fileName: fileName || file.originalname,
      },
    );
  }

  @Post('upload-file-mobile')
  @UseInterceptors(FileInterceptor('file')) // Handle file uploads using NestJS's FileInterceptor
  @AuthMobileToken()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiQuery({
    name: 'path',
    required: false,
    description: 'Optional path where the file will be stored',
  })
  @ApiQuery({
    name: 'fileName',
    required: false,
    description: 'Optional custom file name',
  })
  public async uploadFileMobile(
  @UploadedFile() file: Express.Multer.File, // Use Multer's File type
    @Query('path') path?: string,
    @Query('fileName') fileName?: string,
  ) {
    return this.uploadFileService.uploadFileToPublicBucket(
      {
        file,
        path: path || 'media',
        fileName: fileName || file.originalname,
      },
    );
  }
}
