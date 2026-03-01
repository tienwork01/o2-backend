/* eslint-disable no-restricted-syntax */
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';

import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import * as forge from 'node-forge';
import { SignaturesRepository } from './signatures.repository';
import { UsersRepository } from '../users/users.repository';
import { UploadSignatureDto } from './dtos/upload-signature.dto';

@Injectable()
export class SignaturesService {
  private algorithm = 'aes-256-cbc';

  private key: Buffer;

  private pfxPassword: string;

  constructor(
    private readonly signaturesRepository: SignaturesRepository,

    private readonly userRepository: UsersRepository,

    protected readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    private readonly configService: ConfigService,
  ) {
    const certEncryptionSecret = this.configService.get('app.certEncryptionSecret');

    this.pfxPassword = this.configService.get('app.pfxPassword');

    if (certEncryptionSecret) {
      this.key = crypto
        .createHash('sha256')
        .update(certEncryptionSecret)
        .digest();
    }
  }

  async upload(platformId: number, userId: number, file: Buffer, body: UploadSignatureDto) {
    const { otp, expiredAt } = body;

    const user = await this.userRepository.findUserById(platformId, { id: userId });

    if (user.otp !== otp) {
      throw new BaseException(Errors.OTP.OTP_NOT_MATCH);
    }

    if (user.otpExpiredAt < new Date()) {
      throw new BaseException(Errors.OTP.OTP_IS_EXPIRED);
    }

    const { encrypted, iv } = this.encryptBuffer(file);

    await this.txHost.withTransaction(async () => {
      await this.signaturesRepository.updateMany(platformId, userId, {
        isActive: false,
      });

      await this.signaturesRepository.create({
        platformId,
        userId,
        certificate: encrypted,
        iv,
        expiredAt,
      });
    });

    return 'Created signature successfully';
  }

  async getSignatures(platformId: number, userId: number) {
    return this.signaturesRepository.findMany(platformId, userId);
  }

  async updateStatus(platformId: number, userId: number, id: number, isActive: boolean) {
    const signature = await this.signaturesRepository.findById(platformId, id);

    if (!signature) {
      throw new BaseException(Errors.SIGNATURE.SIGNATURE_NOT_FOUND);
    }

    return this.txHost.withTransaction(async () => {
      if (isActive) {
        await this.signaturesRepository.updateMany(platformId, userId, {
          isActive: false,
        });
      }

      return this.signaturesRepository.update(platformId, id, {
        isActive,
      });
    });
  }

  private encryptBuffer(buffer: Buffer): { encrypted: Buffer; iv: Buffer } {
    if (!this.key) {
      throw new BaseException(Errors.SIGNATURE.NO_CERT_ENCRYPTION_SECRET);
    }

    const iv = crypto.randomBytes(16); // 128-bit IV
    const cipher = crypto.createCipheriv(this.algorithm, this.key, iv);
    const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
    return { encrypted, iv };
  }

  private decryptBuffer(encrypted: Buffer, iv: Buffer): Buffer {
    if (!this.key) {
      throw new BaseException(Errors.SIGNATURE.NO_CERT_ENCRYPTION_SECRET);
    }

    const decipher = crypto.createDecipheriv(this.algorithm, this.key, iv);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted;
  }

  private extractPrivateKeyFromPfx(pfxBuffer: Buffer, pfxPassword: string): string {
    const p12Der = forge.util.createBuffer(pfxBuffer.toString('binary'));
    const p12Asn1 = forge.asn1.fromDer(p12Der);
    const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, pfxPassword);

    // Search for key bags
    const bags = p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag });
    const keyBag = bags[forge.pki.oids.pkcs8ShroudedKeyBag]?.[0];

    if (!keyBag?.key) {
      throw new BaseException(Errors.SIGNATURE.NO_PRIVATE_KEY_FOUND);
    }

    return forge.pki.privateKeyToPem(keyBag.key);
  }

  async signData(platformId: number, userId: number, data: string): Promise<string> {
    const foundSignature = await this.signaturesRepository.findActiveSignature(platformId, userId);

    if (!foundSignature) {
      throw new BaseException(Errors.SIGNATURE.NO_ACTIVE_SIGNATURE_FOUND);
    }

    const decrypted = this.decryptBuffer(foundSignature.certificate, foundSignature.iv);

    const privateKeyPem = this.extractPrivateKeyFromPfx(decrypted, this.pfxPassword);

    const privateKey = forge.pki.privateKeyFromPem(privateKeyPem);

    const md = forge.md.sha256.create();
    md.update(data, 'utf8');
    const signature = privateKey.sign(md);
    return forge.util.encode64(signature);
  }
}
