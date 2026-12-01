import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import {
  LoginDto,
  RefreshTokenDto,
  RegistroDto,
  RestablecerPasswordDto,
  SolicitarRecuperacionDto,
} from '../dto/auth.dto';
import { JwtAuthGuard } from '../security/jwt-auth.guard';

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  private readonly REFRESH_COOKIE_NAME = 'refresh_token';

  constructor(private readonly authService: AuthService) {}

  private setRefreshCookie(res: Response, token: string): void {
    const isProd = process.env.NODE_ENV === 'production';
    res.cookie(this.REFRESH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/auth',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }

  private clearRefreshCookie(res: Response): void {
    const isProd = process.env.NODE_ENV === 'production';
    res.clearCookie(this.REFRESH_COOKIE_NAME, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/auth',
    });
  }

  @Post('registro')
  @ApiOperation({ summary: 'Registrar una nueva cuenta de usuario' })
  async registrar(@Body() dto: RegistroDto) {
    return this.authService.registrar(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Iniciar sesión y obtener tokens' })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { refresh_token, ...respuestaPublica } =
      await this.authService.login(dto);
    this.setRefreshCookie(res, refresh_token);
    return respuestaPublica;
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener perfil del usuario autenticado actual' })
  async me(@Req() req: { user: { id: number } }) {
    return this.authService.obtenerPerfil(req.user.id);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Renovar access token aplicando rotación de refresh token',
  })
  async refresh(
    @Body() dto: RefreshTokenDto | undefined,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokenDesdeCookie = req.cookies?.[this.REFRESH_COOKIE_NAME];
    const rawToken = dto?.refresh_token || tokenDesdeCookie;

    const { refresh_token, ...respuestaPublica } =
      await this.authService.refresh(rawToken);
    this.setRefreshCookie(res, refresh_token);
    return respuestaPublica;
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cerrar sesión y revocar refresh token' })
  async logout(
    @Body() dto: RefreshTokenDto | undefined,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokenDesdeCookie = req.cookies?.[this.REFRESH_COOKIE_NAME];
    const rawToken = dto?.refresh_token || tokenDesdeCookie;

    const resultado = await this.authService.logout(rawToken);
    this.clearRefreshCookie(res);
    return resultado;
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Solicitar enlace/token de recuperación de contraseña',
  })
  async forgotPassword(@Body() dto: SolicitarRecuperacionDto) {
    return this.authService.solicitarRecuperacion(dto);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Restablecer contraseña usando JWT de propósito recovery',
  })
  async resetPassword(
    @Body() dto: RestablecerPasswordDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const resultado = await this.authService.restablecerPassword(dto);
    this.clearRefreshCookie(res);
    return resultado;
  }
}
