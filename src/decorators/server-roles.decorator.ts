import { SetMetadata } from '@nestjs/common';

export const ServerRoles = (...roles: string[]) => SetMetadata('serverRoles', roles);
