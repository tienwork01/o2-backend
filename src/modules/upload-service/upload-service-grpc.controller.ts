import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { Readable } from 'stream';
import { UploadFileServiceAbstract } from './upload-service.abstract';

@Controller()
export class UploadServiceGrpcController {
  constructor(
    private readonly uploadFileService: UploadFileServiceAbstract,
  ) { }

  @GrpcMethod('UploadServices', 'uploadFile')
  async uploadFile(data: { file: Buffer, filename: string, mimetype: string, path: string }) {
    const {
      file, filename, mimetype, path,
    } = data;

    const fileObject = {
      fieldname: 'file',
      originalname: filename,
      encoding: '7bit',
      mimetype,
      size: file.length,
      buffer: file,
      stream: Readable.from(file),
      destination: '',
      filename,
      path,
    };

    const result = await this.uploadFileService.uploadFileToPublicBucket({ file: fileObject, path: path ?? 'media', fileName: fileObject.originalname ?? filename });

    return {
      result,
    };
  }
}
