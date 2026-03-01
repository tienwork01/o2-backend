import 'multer';
import { Express } from 'express';

export abstract class UploadFileServiceAbstract {
  abstract uploadFileToPublicBucket(
    { file, path, fileName }: { file: Express.Multer.File; path: string; fileName: string },
  ): Promise<string>;
}
