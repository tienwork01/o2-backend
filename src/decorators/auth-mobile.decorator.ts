import { UseGuards, applyDecorators } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AuthMobileGuard } from '../guards/auth-mobile.guard';

export function AuthMobileToken() {
  return applyDecorators(ApiBearerAuth(), UseGuards(AuthMobileGuard));
}
