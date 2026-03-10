/* eslint-disable @typescript-eslint/consistent-type-imports */
import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import * as jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';

import { authServiceEnv } from '../env';
import { PrismaService } from '../prisma/prisma.service';
import type {
  AccessTokenPayload,
  AuthTokensResponse,
  AuthUser,
  RefreshTokenPayload,
  UserRole,
} from './auth.types';

const DURATION_PATTERN = /^(\d+)([smhd])$/i;

const durationToMilliseconds = (duration: string): number => {
  const match = DURATION_PATTERN.exec(duration.trim());

  if (!match) {
    throw new Error(
      `Invalid duration format "${duration}". Expected formats like 15m or 7d.`,
    );
  }

  const value = Number.parseInt(match[1], 10);
  const unit = match[2].toLowerCase();
  const unitMap: Record<string, number> = {
    s: 1000,
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
  };

  return value * unitMap[unit];
};

const toExpiresAt = (duration: string): Date =>
  new Date(Date.now() + durationToMilliseconds(duration));

const toJwtExpiresIn = (duration: string): jwt.SignOptions['expiresIn'] =>
  duration as jwt.SignOptions['expiresIn'];

const isUserRole = (value: unknown): value is UserRole =>
  value === 'USER' || value === 'ADMIN';

const toAuthUser = (user: { id: string; email: string; role: unknown }): AuthUser => {
  if (!isUserRole(user.role)) {
    throw new UnauthorizedException('Invalid user role.');
  }

  return {
    id: user.id,
    email: user.email,
    role: user.role,
  };
};

const decodeRefreshToken = (refreshToken: string): RefreshTokenPayload => {
  let decodedToken: string | jwt.JwtPayload;

  try {
    decodedToken = jwt.verify(refreshToken, authServiceEnv.jwtRefreshSecret);
  } catch {
    throw new UnauthorizedException('Invalid refresh token.');
  }

  if (typeof decodedToken !== 'object' || decodedToken === null) {
    throw new UnauthorizedException('Invalid refresh token.');
  }

  const userId = decodedToken.sub;
  const tokenId = decodedToken.tokenId;
  const tokenType = decodedToken.type;

  if (
    typeof userId !== 'string' ||
    typeof tokenId !== 'string' ||
    tokenType !== 'refresh'
  ) {
    throw new UnauthorizedException('Invalid refresh token payload.');
  }

  return {
    sub: userId,
    tokenId,
    type: 'refresh',
  };
};

const tryDecodeRefreshToken = (
  refreshToken: string,
): RefreshTokenPayload | null => {
  try {
    return decodeRefreshToken(refreshToken);
  } catch {
    return null;
  }
};

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register(email: string, password: string): Promise<AuthTokensResponse> {
    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      throw new ConflictException('Email is already registered.');
    }

    const passwordHash = await argon2.hash(password);
    const createdUser = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        role: 'USER',
      },
    });

    return this.issueTokens(toAuthUser(createdUser));
  }

  async login(email: string, password: string): Promise<AuthTokensResponse> {
    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!existingUser) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    const isPasswordValid = await argon2.verify(
      existingUser.passwordHash,
      password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    return this.issueTokens(toAuthUser(existingUser));
  }

  async refresh(refreshToken: string): Promise<AuthTokensResponse> {
    const tokenPayload = decodeRefreshToken(refreshToken);
    const storedRefreshToken = await this.prisma.refreshToken.findUnique({
      where: { id: tokenPayload.tokenId },
      include: { user: true },
    });

    if (!storedRefreshToken || storedRefreshToken.userId !== tokenPayload.sub) {
      throw new UnauthorizedException('Invalid refresh token.');
    }

    if (
      storedRefreshToken.revokedAt !== null ||
      storedRefreshToken.expiresAt <= new Date()
    ) {
      throw new UnauthorizedException('Refresh token expired or revoked.');
    }

    const isTokenHashValid = await argon2.verify(
      storedRefreshToken.tokenHash,
      refreshToken,
    );

    if (!isTokenHashValid) {
      throw new UnauthorizedException('Invalid refresh token.');
    }

    await this.prisma.refreshToken.update({
      where: { id: storedRefreshToken.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokens(toAuthUser(storedRefreshToken.user));
  }

  async logout(refreshToken: string): Promise<{ loggedOut: true }> {
    const tokenPayload = tryDecodeRefreshToken(refreshToken);

    if (!tokenPayload) {
      return { loggedOut: true };
    }

    const storedRefreshToken = await this.prisma.refreshToken.findUnique({
      where: { id: tokenPayload.tokenId },
    });

    if (
      !storedRefreshToken ||
      storedRefreshToken.userId !== tokenPayload.sub ||
      storedRefreshToken.revokedAt !== null ||
      storedRefreshToken.expiresAt <= new Date()
    ) {
      return { loggedOut: true };
    }

    const isTokenHashValid = await argon2.verify(
      storedRefreshToken.tokenHash,
      refreshToken,
    );

    if (!isTokenHashValid) {
      return { loggedOut: true };
    }

    await this.prisma.refreshToken.update({
      where: { id: storedRefreshToken.id },
      data: { revokedAt: new Date() },
    });

    return { loggedOut: true };
  }

  async me(user: AuthUser): Promise<AuthUser> {
    return user;
  }

  private async issueTokens(user: AuthUser): Promise<AuthTokensResponse> {
    const accessTokenPayload: AccessTokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      type: 'access',
    };

    const refreshTokenId = randomUUID();
    const refreshTokenPayload: RefreshTokenPayload = {
      sub: user.id,
      tokenId: refreshTokenId,
      type: 'refresh',
    };

    const accessToken = jwt.sign(
      accessTokenPayload,
      authServiceEnv.jwtAccessSecret,
      {
        expiresIn: toJwtExpiresIn(authServiceEnv.jwtAccessTtl),
      },
    );

    const refreshToken = jwt.sign(
      refreshTokenPayload,
      authServiceEnv.jwtRefreshSecret,
      {
        expiresIn: toJwtExpiresIn(authServiceEnv.jwtRefreshTtl),
      },
    );

    const refreshTokenHash = await argon2.hash(refreshToken);
    await this.prisma.refreshToken.create({
      data: {
        id: refreshTokenId,
        userId: user.id,
        tokenHash: refreshTokenHash,
        expiresAt: toExpiresAt(authServiceEnv.jwtRefreshTtl),
      },
    });

    return {
      accessToken,
      refreshToken,
      user,
    };
  }
}
