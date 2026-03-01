import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';

import { COMMON_CONSTANT, Errors, PrismaError } from '@n-constants';
import { DEFAULT_OTP } from '@n-constants/validation.constant';
import { BaseException } from '@n-exceptions';
import { JwtPayloadModel } from '@n-models';
import { Prisma } from '@prisma/client';
import { QRCodeJwtPayloadModel } from '@n-models/qr-code-jwt-payload.model';
import { UsersRepository } from '../users/users.repository';
import { RefreshTokensService } from './refresh-tokens.service';

import { CategoriesRepository } from '../categories/categories.repository';
import {
  ForgotPasswordDto,
  LoginDto,
  OtpDto,
  RegisterDto,
  ResetPasswordDto,
} from './dtos';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly refreshTokenService: RefreshTokensService,
    private readonly categoriesRepository: CategoriesRepository,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) { }

  public async register(registrationData: RegisterDto) {
    const hashedPassword = await bcrypt.hash(
      registrationData.password,
      COMMON_CONSTANT.SALT_ROUND,
    );

    const dataUser: any = {
      ...registrationData,
      password: hashedPassword,
    };

    try {
      const createdUser = await this.usersRepository.createUser(dataUser);
      createdUser.password = undefined;
      return createdUser;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error?.code === PrismaError.UniqueConstraintFailed
      ) {
        throw new BaseException(Errors.AUTH.PHONE_EXISTED);
      }
      throw new BaseException(Errors.DEFAULT);
    }
  }

  public async login(loginData: LoginDto) {
    const { phone, password, platformId } = loginData;

    // User authentication
    const user = await this.getAuthenticatedUser(phone, password, platformId);

    const branchIds = await this.categoriesRepository.getListCategoriesByUserId(user.id, 'branch');
    const warehouseIds = await this.categoriesRepository.getListCategoriesByUserId(user.id, 'warehouse');
    const titleIds = await this.categoriesRepository.getListCategoriesByUserId(user.id, 'title');
    const branches = await this.categoriesRepository.getListCategoriesAndNameByUserId(user.id, 'branch');
    const warehouses = await this.categoriesRepository.getListCategoriesAndNameByUserId(user.id, 'warehouse');

    // Generate token
    const { accessToken, refreshToken } = await this.generateToken({
      id: user.id,
      phone: user.phone,
      platformId: user.platformId,
      branchIds,
      branches,
      warehouseIds,
      name: user.name,
      warehouses,
      ipPhone: user.ipPhone,
      // avatarUrl: user.avatarUrl,
      titleIds,
      roleIds: user.roles.map((role) => role.id),
    });

    return {
      accessToken,
      refreshToken,
      user: {
        ...user,
        branchIds,
        titleIds,
        warehouseIds,
        warehouses,
        branches,
      },
    };
  }

  public async refresh(refreshToken: string | null) {
    // Verify refreshToken
    const payload = await this.jwtService.verifyAsync(refreshToken, {
      secret: this.configService.get('app.refreshTokenSecret'),
    });

    delete payload.iat;
    delete payload.exp;

    // Check refreshToken in white list
    const foundedRefreshToken = await this.refreshTokenService.findByValue(
      refreshToken,
    );

    if (!foundedRefreshToken) {
      throw new BaseException(Errors.AUTH.INVALID_REFRESH_TOKEN);
    }

    const user = await this.usersRepository.findUserByPhone({
      phone: payload.phone,
      platformId: payload.platformId,
      enrichPermission: true,
    });

    const branchIds = await this.categoriesRepository.getListCategoriesByUserId(user.id, 'branch');
    const titleIds = await this.categoriesRepository.getListCategoriesByUserId(user.id, 'title');
    const warehouseIds = await this.categoriesRepository.getListCategoriesByUserId(user.id, 'warehouse');
    const branches = await this.categoriesRepository.getListCategoriesAndNameByUserId(user.id, 'branch');
    const warehouses = await this.categoriesRepository.getListCategoriesAndNameByUserId(user.id, 'warehouse');

    const accessToken = await this.jwtService.signAsync({
      id: user.id,
      phone: user.phone,
      platformId: user.platformId,
      branchIds,
      branches,
      warehouses,
      warehouseIds,
      ipPhone: user.ipPhone,
      name: user.name,
      avatarUrl: user.avatarUrl,
      titleIds,
      refreshTokenId: foundedRefreshToken.id,
      roleIds: user.roles.map((role) => role.id),
    });

    return {
      accessToken,
      user: {
        ...user,
        branchIds,
        titleIds,
        warehouses,
        warehouseIds,
        branches,
      },
    };
  }

  private async generateToken(
    payload: JwtPayloadModel,
  ) {
    // Generate refreshToken
    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get('app.refreshTokenSecret'),
      expiresIn: `${this.configService.get('app.refreshTokenExpTime')}`,
    });

    const newRefreshToken = await this.refreshTokenService.create({
      value: refreshToken,
      userId: payload.id,
      platformId: payload.platformId,
    });

    // Generate accessToken with payload have refreshTokenId
    const accessToken = await this.jwtService.signAsync({
      ...payload,
      refreshTokenId: newRefreshToken.id,
    }, {
      secret: this.configService.get('app.accessTokenSecret'),
      expiresIn: `${this.configService.get('app.accessTokenExpTime')}`,
    });

    return {
      refreshToken,
      accessToken,
    };
  }

  private async generateQRCodeToken(
    payload: QRCodeJwtPayloadModel,
  ) {
    const qrCodeToken = await this.jwtService.signAsync({
      ...payload,
    }, {
      secret: this.configService.get('app.qrCodeTokenSecret'),
      expiresIn: `${this.configService.get('app.qrCodeTokenExpTime')}`,
    });

    return {
      qrCodeToken,
    };
  }

  private async getAuthenticatedUser(
    phone: string,
    plainTextPassword: string,
    platformId: number,
  ) {
    const user = await this.usersRepository.findUserByPhone({
      phone,
      platformId,
      enrichPermission: true,
    });

    if (!user) throw new BaseException(Errors.AUTH.WRONG_CREDENTIALS);

    const checkPassword = await bcrypt.compare(
      plainTextPassword,
      user.password,
    );

    if (!checkPassword) {
      throw new BaseException(Errors.AUTH.WRONG_CREDENTIALS);
    }

    user.password = undefined;
    return user;
  }

  public async logOut(refreshTokenId: number) {
    return this.refreshTokenService.deleteById(refreshTokenId);
  }

  public async forgotPassword(body: ForgotPasswordDto) {
    const { phone, platformId } = body;
    const OTP = DEFAULT_OTP;

    const user = await this.usersRepository.findUserByPhone({
      phone,
      platformId,
    });

    if (!user) {
      throw new BaseException(Errors.AUTH.USER_NOT_FOUND);
    }

    const dataUser: any = {
      otp: OTP,
      otpExpiredAt: new Date(Date.now() + 60000),
    };

    await this.usersRepository.updateUser(user.id, dataUser);

    return {
      otp: OTP,
    };
  }

  public async getAccessTokenByOTP(body: OtpDto) {
    const { phone, otp, platformId } = body;

    const user = await this.usersRepository.findUserByPhone({
      phone,
      platformId,
    });

    if (!user) {
      throw new BaseException(Errors.AUTH.USER_NOT_FOUND);
    }

    if (user.otp !== otp) {
      throw new BaseException(Errors.OTP.OTP_NOT_MATCH);
    }

    if (user.otpExpiredAt < new Date()) {
      throw new BaseException(Errors.OTP.OTP_IS_EXPIRED);
    }

    const branchIds = await this.categoriesRepository.getListCategoriesByUserId(user.id, 'branch');
    const titleIds = await this.categoriesRepository.getListCategoriesByUserId(user.id, 'title');
    const warehouseIds = await this.categoriesRepository.getListCategoriesByUserId(user.id, 'warehouse');
    const branches = await this.categoriesRepository.getListCategoriesAndNameByUserId(user.id, 'branch');
    const warehouses = await this.categoriesRepository.getListCategoriesAndNameByUserId(user.id, 'warehouse');
    const token = await this.generateToken({
      id: user.id,
      phone: user.phone,
      platformId: user.platformId,
      branchIds,
      branches,
      warehouses,
      warehouseIds,
      name: user.name,
      // avatarUrl: user.avatarUrl,
      titleIds,
      roleIds: user.roles.map((role) => role.id),
    });
    return {
      accessToken: token.accessToken,
    };
  }

  public async resetPassword(body: ResetPasswordDto, userId: number) {
    const { newPassword } = body;
    const hashedPassword = await bcrypt.hash(
      newPassword,
      COMMON_CONSTANT.SALT_ROUND,
    );

    const dataUser: any = {
      password: hashedPassword,
    };

    await this.usersRepository.updateUser(userId, dataUser);
  }

  public async getQRCodeToken(platformId: number, customerId: number) {
    const { qrCodeToken } = await this.generateQRCodeToken({
      platformId,
      customerId,
    });
    return {
      qrCodeToken,
    };
  }
}
