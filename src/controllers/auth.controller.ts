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
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import {
  LoginDto,
  RefreshTokenDto,
  RegistroDto,
  RestablecerPasswordDto,
  SolicitarRecuperacionDto,
} from '../dto/auth.dto';
import { UsuarioRespuestaDto } from '../dto/usuario-respuesta.dto';
import { JwtAuthGuard } from '../security/jwt-auth.guard';
import { RespuestaError } from '../http-error.filter';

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
  @ApiOperation({
    summary: 'Registrar una nueva cuenta de usuario',
    description:
      'Crea un usuario con rol user por defecto y contraseña hasheada con Argon2id (mínimo 12 caracteres).',
  })
  @ApiCreatedResponse({
    description: 'Cuenta registrada exitosamente.',
    type: UsuarioRespuestaDto,
  })
  @RespuestaError(
    409,
    'El correo electrónico ya está registrado.',
    'EMAIL_ALREADY_EXISTS',
    'El correo electrónico ya se encuentra registrado',
  )
  @RespuestaError(
    422,
    'Datos inválidos o contraseña menor a 12 caracteres.',
    'VALIDATION_ERROR',
    'Error en la validación de los datos enviados',
    ['La contraseña debe tener al menos 12 caracteres'],
  )
  async registrar(@Body() dto: RegistroDto) {
    return this.authService.registrar(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Iniciar sesión y obtener Access JWT + cookie HttpOnly de refresh',
  })
  @ApiOkResponse({
    description:
      'Inicio de sesión exitoso. Devuelve access_token Bearer y establece refresh_token en cookie HttpOnly.',
  })
  @RespuestaError(
    401,
    'Credenciales inválidas o cuenta inactiva.',
    'INVALID_CREDENTIALS',
    'Credenciales inválidas',
  )
  @RespuestaError(
    429,
    'Cuenta bloqueada temporalmente por múltiples intentos fallidos.',
    'TOO_MANY_LOGIN_ATTEMPTS',
    'Demasiados intentos fallidos. Intenta nuevamente en unos minutos.',
  )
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
  @ApiOkResponse({ description: 'Perfil del usuario autenticado.' })
  @RespuestaError(
    401,
    'No autenticado, token expirado o sesión revocada.',
    'MISSING_TOKEN',
    'Se requiere token de autenticación Bearer',
  )
  async me(@Req() req: { user: { id: number } }) {
    return this.authService.obtenerPerfil(req.user.id);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Renovar access token aplicando rotación de refresh token',
    description:
      'Lee el refresh token desde la cookie HttpOnly (o body opcional), lo rota y revoca toda la familia si detecta reutilización.',
  })
  @ApiOkResponse({
    description: 'Nuevo access_token emitido y cookie refresh_token rotada.',
  })
  @RespuestaError(
    401,
    'Refresh token ausente, expirado, inválido o reutilizado.',
    'INVALID_REFRESH_TOKEN',
    'Refresh token inválido',
  )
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
  @ApiOkResponse({ description: 'Sesión revocada y cookie eliminada.' })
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
  @ApiOkResponse({ description: 'Respuesta genérica de solicitud recibida.' })
  @RespuestaError(
    429,
    'Límite de solicitudes de recuperación excedido.',
    'TOO_MANY_RECOVERY_REQUESTS',
    'Demasiadas solicitudes de recuperación. Espera unos minutos.',
  )
  async forgotPassword(@Body() dto: SolicitarRecuperacionDto) {
    return this.authService.solicitarRecuperacion(dto);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Restablecer contraseña usando JWT de propósito recovery',
  })
  @ApiOkResponse({
    description: 'Contraseña actualizada y sesiones previas invalidadas.',
  })
  @RespuestaError(
    401,
    'Token de recuperación inválido, expirado o ya utilizado.',
    'RECOVERY_TOKEN_USED_OR_INVALID',
    'El enlace de recuperación ya fue utilizado o ha expirado',
  )
  async resetPassword(
    @Body() dto: RestablecerPasswordDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const resultado = await this.authService.restablecerPassword(dto);
    this.clearRefreshCookie(res);
    return resultado;
  }
}
