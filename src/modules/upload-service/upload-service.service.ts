import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UploadFileServiceAbstract } from './upload-service.abstract';
import 'multer';
import { Express } from 'express';

@Injectable()
export class UploadFileService implements UploadFileServiceAbstract {
  private s3Client: S3Client;

  constructor(private readonly configService: ConfigService) {
    this.s3Client = new S3Client({
      region: configService.get<string>('app.awsRegion'),
      credentials: {
        accessKeyId: configService.get<string>('app.awsAccessKeyId'),
        secretAccessKey: configService.get<string>('app.awsSecretAccessKey'),
      },
    });
  }

  async uploadFileToPublicBucket(
    { file, path, fileName }: { file: Express.Multer.File; path: string; fileName: string },
  ): Promise<string> {
    const bucketName = this.configService.get<string>('app.awsS3PublicBucket');

    const key = `${path}/${Date.now().toString()}-${fileName}`;

    await this.s3Client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
        // ACL: 'public-read',
        ContentLength: file.size,
      }),
    );

    return `${this.configService.get<string>('app.uploadUrl')}/${key}`;
  }
}
