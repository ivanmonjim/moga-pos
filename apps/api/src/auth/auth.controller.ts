import { Body, Controller, HttpCode, Post, Req, Res, UnauthorizedException, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { VerifyAdminDto } from './dto/verify-admin.dto';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { JwtPayload } from '../common/types/auth-context';

const ACCESS_COOKIE = 'moga_access_token';
const REFRESH_COOKIE = 'moga_refresh_token';

const baseCookieOpts = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};

@Controller()
export class AuthController {
  constructor(private auth: AuthService) {}

  private setAuthCookies(res: Response, tokens: { accessToken: string; refreshToken: string }) {
    res.cookie(ACCESS_COOKIE, tokens.accessToken, { ...baseCookieOpts, maxAge: 15 * 60 * 1000 });
    res.cookie(REFRESH_COOKIE, tokens.refreshToken, { ...baseCookieOpts, maxAge: 7 * 24 * 60 * 60 * 1000 });
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('moga/auth/login')
  @HttpCode(200)
  async loginMoga(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const result = await this.auth.loginMoga(dto.email, dto.password, req.ip);
    this.setAuthCookies(res, result.tokens);
    return { usuario: result.usuario };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('app/auth/login')
  @HttpCode(200)
  async loginEmpresa(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const result = await this.auth.loginEmpresa(dto.email, dto.password, req.ip);
    this.setAuthCookies(res, result.tokens);
    return { usuario: result.usuario };
  }

  @Public()
  @Post('auth/refresh')
  @HttpCode(200)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const refreshToken = req.cookies?.[REFRESH_COOKIE];
    if (!refreshToken) throw new UnauthorizedException('No hay sesión.');
    const tokens = await this.auth.refresh(refreshToken);
    this.setAuthCookies(res, tokens);
    return { ok: true };
  }

  @Post('auth/logout')
  @HttpCode(200)
  async logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(ACCESS_COOKIE, baseCookieOpts);
    res.clearCookie(REFRESH_COOKIE, baseCookieOpts);
    return { ok: true };
  }

  @UseGuards(JwtAuthGuard)
  @Post('moga/auth/me')
  @HttpCode(200)
  async meMoga(@CurrentUser() user: JwtPayload) {
    if (user.tipo !== 'moga') throw new UnauthorizedException();
    return { usuario: await this.auth.meMoga(user.sub) };
  }

  @UseGuards(JwtAuthGuard)
  @Post('app/auth/me')
  @HttpCode(200)
  async meEmpresa(@CurrentUser() user: JwtPayload) {
    if (user.tipo !== 'empresa') throw new UnauthorizedException();
    return { usuario: await this.auth.meEmpresa(user.sub) };
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('app/auth/verificar-admin')
  @HttpCode(200)
  async verifyAdmin(@CurrentUser() user: JwtPayload, @Body() dto: VerifyAdminDto) {
    if (user.tipo !== 'empresa') throw new UnauthorizedException();
    const ok = await this.auth.verifyAdmin(user.sub, dto);
    return { ok };
  }
}
