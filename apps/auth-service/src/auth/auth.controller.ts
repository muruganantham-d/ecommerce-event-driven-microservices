/* eslint-disable @typescript-eslint/consistent-type-imports */
import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';

import { AuthService } from './auth.service';
import type { AuthTokensResponse, AuthUser } from './auth.types';
import { LoginDto } from './dto/login.dto';
import { LogoutDto } from './dto/logout.dto';
import { RefreshDto } from './dto/refresh.dto';
import { RegisterDto } from './dto/register.dto';
import { AccessTokenGuard } from './guards/access-token.guard';

type RequestWithUser = {
  user?: AuthUser;
};

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('auth/register')
  register(@Body() dto: RegisterDto): Promise<AuthTokensResponse> {
    return this.authService.register(dto.email, dto.password);
  }

  @Post('auth/login')
  login(@Body() dto: LoginDto): Promise<AuthTokensResponse> {
    return this.authService.login(dto.email, dto.password);
  }

  @Post('auth/refresh')
  refresh(@Body() dto: RefreshDto): Promise<AuthTokensResponse> {
    return this.authService.refresh(dto.refreshToken);
  }

  @Post('auth/logout')
  logout(@Body() dto: LogoutDto): Promise<{ loggedOut: true }> {
    return this.authService.logout(dto.refreshToken);
  }

  @UseGuards(AccessTokenGuard)
  @Get('me')
  me(@Req() request: RequestWithUser): Promise<AuthUser> {
    if (!request.user) {
      throw new UnauthorizedException('Unauthorized.');
    }

    return this.authService.me(request.user);
  }
}
