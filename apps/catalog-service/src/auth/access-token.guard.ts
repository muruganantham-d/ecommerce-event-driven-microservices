import {
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

import { catalogServiceEnv } from '../env';
import type { RequestUser, UserRole } from './auth.types';

type RequestWithUser = {
  headers: Record<string, string | string[] | undefined>;
  user?: RequestUser;
};

const isUserRole = (value: unknown): value is UserRole =>
  value === 'USER' || value === 'ADMIN';

const getHeaderValue = (
  headers: Record<string, string | string[] | undefined>,
  name: string,
): string | undefined => {
  const value = headers[name];

  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
};

@Injectable()
export class AccessTokenGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const authorizationHeader = getHeaderValue(request.headers, 'authorization');

    if (
      typeof authorizationHeader !== 'string' ||
      !authorizationHeader.startsWith('Bearer ')
    ) {
      throw new UnauthorizedException('Missing or invalid Authorization header.');
    }

    const token = authorizationHeader.slice('Bearer '.length).trim();

    if (token === '') {
      throw new UnauthorizedException('Missing access token.');
    }

    let decodedToken: string | jwt.JwtPayload;

    try {
      decodedToken = jwt.verify(token, catalogServiceEnv.jwtAccessSecret);
    } catch {
      throw new UnauthorizedException('Invalid access token.');
    }

    if (typeof decodedToken !== 'object' || decodedToken === null) {
      throw new UnauthorizedException('Invalid access token.');
    }

    const userId = decodedToken.sub;
    const email = decodedToken.email;
    const role = decodedToken.role;
    const tokenType = decodedToken.type;

    if (
      typeof userId !== 'string' ||
      typeof email !== 'string' ||
      !isUserRole(role) ||
      tokenType !== 'access'
    ) {
      throw new UnauthorizedException('Invalid access token payload.');
    }

    request.user = {
      id: userId,
      email,
      role,
    };

    return true;
  }
}
