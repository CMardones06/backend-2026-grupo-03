import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { UsuarioRepository } from '../repositories/usuario.repository';
import { RefreshTokenRepository } from '../repositories/refresh-token.repository';
import { PasswordResetTokenRepository } from '../repositories/password-reset-token.repository';
import { PasswordHasher } from '../security/password.hasher';
import { TokenService } from '../security/token.service';
import { UsuarioDomain, RolUsuario } from '../domain/usuario.domain';
import { UsuarioMapper } from '../mappers/usuario.mapper';
import {
  RegistroDto,
  LoginDto,
  SolicitarRecuperacionDto,
  RestablecerPasswordDto,
} from '../dto/auth.dto';

interface IntentoLogin {
  fallos: number;
  bloqueadoHasta: number | null;
}

@Injectable()
export class AuthService {
  // Control de abuso en memoria (5 intentos fallidos -> bloqueo de 5 minutos)
  private readonly intentosLogin = new Map<string, IntentoLogin>();
  private readonly solicitudesRecuperacion = new Map<string, number[]>();

  private readonly MAX_INTENTOS = 5;
  private readonly BLOQUEO_MS = 5 * 60 * 1000;
  private readonly REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 días

  constructor(
    private readonly usuarioRepository: UsuarioRepository,
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly passwordResetTokenRepository: PasswordResetTokenRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async registrar(dto: RegistroDto) {
    const email = dto.email.trim().toLowerCase();
    const existente = await this.usuarioRepository.findByEmail(email);

    if (existente) {
      throw new ConflictException({
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'El correo electrónico ya se encuentra registrado',
      });
    }

    const passwordHash = await this.passwordHasher.hashPassword(dto.password);

    // Siempre se crea como 'user' (sin autoasignación de rol)
    const nuevoUsuario = new UsuarioDomain(
      null,
      dto.nombre,
      email,
      RolUsuario.USER,
      true,
      passwordHash,
      1,
    );

    const guardado = await this.usuarioRepository.save(nuevoUsuario);
    return UsuarioMapper.toResponse(guardado);
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    this.verificarBloqueoLogin(email);

    const usuario = await this.usuarioRepository.findByEmail(email);

    // Verificación en tiempo constante / respuesta genérica para no filtrar existencia
    if (!usuario || !usuario.puedeIniciarSesion() || !usuario.password_hash) {
      this.registrarFalloLogin(email);
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Credenciales inválidas',
      });
    }

    const passwordValida = await this.passwordHasher.verifyPassword(
      usuario.password_hash,
      dto.password,
    );

    if (!passwordValida) {
      this.registrarFalloLogin(email);
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Credenciales inválidas',
      });
    }

    // Login exitoso: limpiar contador de fallos
    this.intentosLogin.delete(email);

    return this.emitirParDeTokens(usuario);
  }

  async obtenerPerfil(usuarioId: number) {
    const usuario =
      await this.usuarioRepository.findByIdWithRelations(usuarioId);
    if (!usuario) {
      throw new UnauthorizedException({
        code: 'USER_NOT_FOUND',
        message: 'Usuario no válido',
      });
    }
    return UsuarioMapper.toDetailResponse(usuario);
  }

  async refresh(rawRefreshToken?: string) {
    if (!rawRefreshToken) {
      throw new UnauthorizedException({
        code: 'MISSING_REFRESH_TOKEN',
        message: 'No se proporcionó un refresh token',
      });
    }

    const tokenHash = this.passwordHasher.hashToken(rawRefreshToken);
    const registro =
      await this.refreshTokenRepository.findByTokenHash(tokenHash);

    if (!registro) {
      throw new UnauthorizedException({
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Refresh token inválido',
      });
    }

    // DETECCIÓN DE REUTILIZACIÓN: si ya estaba revocado, revocar toda la familia/sesiones del usuario
    if (registro.revoked) {
      await this.refreshTokenRepository.revokeAllForUser(registro.usuario_id);
      throw new UnauthorizedException({
        code: 'REFRESH_TOKEN_REUSED',
        message:
          'Se detectó reutilización de token; todas las sesiones fueron revocadas',
      });
    }

    if (new Date(registro.expires_at) <= new Date()) {
      await this.refreshTokenRepository.revokeToken(registro.id);
      throw new UnauthorizedException({
        code: 'REFRESH_TOKEN_EXPIRED',
        message: 'El refresh token ha expirado',
      });
    }

    const usuario = await this.usuarioRepository.findById(registro.usuario_id);
    if (!usuario || !usuario.activo || usuario.id === null) {
      throw new UnauthorizedException({
        code: 'USER_INACTIVE',
        message: 'Cuenta no disponible',
      });
    }

    // ROTACIÓN: emitir nuevo par y marcar el anterior como revocado apuntando al nuevo
    const nuevoRawRefresh = this.passwordHasher.generateOpaqueToken();
    const nuevoHashRefresh = this.passwordHasher.hashToken(nuevoRawRefresh);

    await this.refreshTokenRepository.revokeToken(
      registro.id,
      nuevoHashRefresh,
    );

    await this.refreshTokenRepository.createAndSave({
      usuario_id: usuario.id,
      token_hash: nuevoHashRefresh,
      expires_at: new Date(Date.now() + this.REFRESH_TTL_MS),
    });

    const accessToken = this.tokenService.signAccessToken({
      id: usuario.id,
      email: usuario.email,
      rol: usuario.rol,
      token_version: usuario.token_version,
    });

    return {
      access_token: accessToken,
      refresh_token: nuevoRawRefresh,
      token_type: 'Bearer',
      expires_in: process.env.JWT_ACCESS_EXPIRES || '15m',
    };
  }

  async logout(rawRefreshToken?: string): Promise<{ message: string }> {
    if (rawRefreshToken) {
      const tokenHash = this.passwordHasher.hashToken(rawRefreshToken);
      const registro =
        await this.refreshTokenRepository.findByTokenHash(tokenHash);
      if (registro && !registro.revoked) {
        await this.refreshTokenRepository.revokeToken(registro.id);
      }
    }

    return { message: 'Sesión cerrada correctamente' };
  }

  async solicitarRecuperacion(dto: SolicitarRecuperacionDto) {
    const email = dto.email.trim().toLowerCase();
    this.verificarRateLimitRecuperacion(email);

    const usuario = await this.usuarioRepository.findByEmail(email);

    let debugRecoveryData:
      { reset_token: string; reset_link: string } | undefined;

    // Solo genera token si el usuario existe y está activo, pero SIEMPRE responde igual
    if (usuario && usuario.activo && usuario.id !== null) {
      const { token, jti, expiresAt } = this.tokenService.signRecoveryToken(
        usuario.id,
      );

      await this.passwordResetTokenRepository.createAndSave({
        jti,
        usuario_id: usuario.id,
        expires_at: expiresAt,
      });

      // Canal de prueba controlado (solo si no estamos en producción estricta)
      if (process.env.NODE_ENV !== 'production') {
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        debugRecoveryData = {
          reset_token: token,
          reset_link: `${frontendUrl}/reset-password?token=${token}`,
        };
      }
    }

    return {
      message:
        'Si el correo electrónico existe en nuestros registros, recibirás instrucciones para restablecer tu contraseña.',
      ...(debugRecoveryData ? { debug: debugRecoveryData } : {}),
    };
  }

  async restablecerPassword(
    dto: RestablecerPasswordDto,
  ): Promise<{ message: string }> {
    // 1. Verificar firma, algoritmo, exp y propósito === 'recovery'
    const payload = this.tokenService.verifyRecoveryToken(dto.token);

    // 2. Comprobar uso único en SQLite por jti
    const registroToken = await this.passwordResetTokenRepository.findByJti(
      payload.jti,
    );

    if (
      !registroToken ||
      registroToken.used ||
      new Date(registroToken.expires_at) <= new Date()
    ) {
      throw new UnauthorizedException({
        code: 'RECOVERY_TOKEN_USED_OR_INVALID',
        message: 'El enlace de recuperación ya fue utilizado o ha expirado',
      });
    }

    // 3. Obtener usuario EXCLUSIVAMENTE desde el sub del token validado
    const usuario = await this.usuarioRepository.findById(payload.sub);
    if (!usuario || !usuario.activo || usuario.id === null) {
      throw new UnauthorizedException({
        code: 'INVALID_USER',
        message: 'No se pudo completar el restablecimiento',
      });
    }

    // 4. Hashear nueva clave con Argon2id, actualizar usuario e incrementar token_version
    const nuevoHash = await this.passwordHasher.hashPassword(dto.new_password);
    await this.usuarioRepository.updatePasswordAndInvalidateSessions(
      usuario.id,
      nuevoHash,
    );

    // 5. Marcar jti como consumido, anular otros tokens pendientes y revocar todos los refresh tokens
    await this.passwordResetTokenRepository.markAsUsed(registroToken.id);
    await this.passwordResetTokenRepository.invalidatePendingForUser(
      usuario.id,
    );
    await this.refreshTokenRepository.revokeAllForUser(usuario.id);

    // Limpiar posibles bloqueos previos de login
    this.intentosLogin.delete(usuario.email);

    return {
      message:
        'Contraseña restablecida exitosamente. Por favor inicia sesión nuevamente.',
    };
  }

  private async emitirParDeTokens(usuario: UsuarioDomain) {
    if (usuario.id === null) {
      throw new Error('Usuario sin ID persistido');
    }

    const accessToken = this.tokenService.signAccessToken({
      id: usuario.id,
      email: usuario.email,
      rol: usuario.rol,
      token_version: usuario.token_version,
    });

    const rawRefreshToken = this.passwordHasher.generateOpaqueToken();
    const refreshTokenHash = this.passwordHasher.hashToken(rawRefreshToken);

    await this.refreshTokenRepository.createAndSave({
      usuario_id: usuario.id,
      token_hash: refreshTokenHash,
      expires_at: new Date(Date.now() + this.REFRESH_TTL_MS),
    });

    return {
      access_token: accessToken,
      refresh_token: rawRefreshToken,
      token_type: 'Bearer',
      expires_in: process.env.JWT_ACCESS_EXPIRES || '15m',
      usuario: UsuarioMapper.toResponse(usuario),
    };
  }

  private verificarBloqueoLogin(email: string): void {
    const registro = this.intentosLogin.get(email);
    if (!registro || !registro.bloqueadoHasta) return;

    if (Date.now() < registro.bloqueadoHasta) {
      throw new HttpException(
        {
          code: 'TOO_MANY_LOGIN_ATTEMPTS',
          message:
            'Demasiados intentos fallidos. Intenta nuevamente en unos minutos.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    this.intentosLogin.delete(email);
  }

  private registrarFalloLogin(email: string): void {
    const actual = this.intentosLogin.get(email) ?? {
      fallos: 0,
      bloqueadoHasta: null,
    };
    actual.fallos += 1;

    if (actual.fallos >= this.MAX_INTENTOS) {
      actual.bloqueadoHasta = Date.now() + this.BLOQUEO_MS;
    }

    this.intentosLogin.set(email, actual);
  }

  private verificarRateLimitRecuperacion(email: string): void {
    const ahora = Date.now();
    const ventanaMs = 15 * 60 * 1000; // 15 minutos
    const historial = (this.solicitudesRecuperacion.get(email) ?? []).filter(
      (ts) => ahora - ts < ventanaMs,
    );

    if (historial.length >= 3) {
      throw new HttpException(
        {
          code: 'TOO_MANY_RECOVERY_REQUESTS',
          message:
            'Demasiadas solicitudes de recuperación. Espera unos minutos.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    historial.push(ahora);
    this.solicitudesRecuperacion.set(email, historial);
  }
}
