jest.mock('../security/token.service', () => ({
  TokenService: jest.fn(),
}));

import {
  ConflictException,
  HttpException,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { PasswordHasher } from '../security/password.hasher';
import { RolUsuario, UsuarioDomain } from '../domain/usuario.domain';

describe('AuthService', () => {
  let authService: AuthService;
  let usuarioRepo: any;
  let refreshRepo: any;
  let resetRepo: any;
  let hasher: PasswordHasher;
  let tokenService: any;

  beforeEach(() => {
    usuarioRepo = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      findByIdWithRelations: jest.fn(),
      save: jest.fn(),
      updatePasswordAndInvalidateSessions: jest.fn(),
    };
    refreshRepo = {
      createAndSave: jest.fn(),
      findByTokenHash: jest.fn(),
      revokeToken: jest.fn(),
      revokeAllForUser: jest.fn(),
    };
    resetRepo = {
      createAndSave: jest.fn(),
      findByJti: jest.fn(),
      markAsUsed: jest.fn(),
      invalidatePendingForUser: jest.fn(),
    };
    tokenService = {
      signAccessToken: jest.fn().mockReturnValue('mocked-access-jwt-token'),
      verifyAccessToken: jest.fn(),
      signRecoveryToken: jest.fn(),
      verifyRecoveryToken: jest.fn(),
    };

    hasher = new PasswordHasher();
    authService = new AuthService(
      usuarioRepo,
      refreshRepo,
      resetRepo,
      hasher,
      tokenService,
    );
  });

  it('debe registrar un usuario con rol user y contraseña hasheada con Argon2id', async () => {
    usuarioRepo.findByEmail.mockResolvedValue(null);
    usuarioRepo.save.mockImplementation(
      async (u: UsuarioDomain) =>
        new UsuarioDomain(
          10,
          u.nombre,
          u.email,
          u.rol,
          u.activo,
          u.password_hash,
          u.token_version,
        ),
    );

    const res = await authService.registrar({
      nombre: 'Ana Torres',
      email: 'ANA@Example.com',
      password: 'ClaveSuperSegura2026!',
    });

    expect(res.id).toBe(10);
    expect(res.email).toBe('ana@example.com');
    expect(res.rol).toBe(RolUsuario.USER);
    expect((res as any).password_hash).toBeUndefined();
    const guardado: UsuarioDomain = usuarioRepo.save.mock.calls[0][0];
    expect(guardado.password_hash).toContain('$argon2id$');
  });

  it('debe rechazar con 409 si el correo ya existe al registrar', async () => {
    usuarioRepo.findByEmail.mockResolvedValue(
      new UsuarioDomain(1, 'Ana', 'ana@example.com', RolUsuario.USER, true),
    );

    await expect(
      authService.registrar({
        nombre: 'Ana',
        email: 'ana@example.com',
        password: 'ClaveSuperSegura2026!',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('debe bloquear temporalmente tras 5 intentos fallidos de login (429)', async () => {
    const hash = await hasher.hashPassword('ClaveCorrecta2026!');
    usuarioRepo.findByEmail.mockResolvedValue(
      new UsuarioDomain(
        1,
        'Ana',
        'ana@example.com',
        RolUsuario.USER,
        true,
        hash,
        1,
      ),
    );

    for (let i = 0; i < 5; i++) {
      await expect(
        authService.login({
          email: 'ana@example.com',
          password: 'ClaveMala2026!',
        }),
      ).rejects.toThrow(UnauthorizedException);
    }

    await expect(
      authService.login({
        email: 'ana@example.com',
        password: 'ClaveCorrecta2026!',
      }),
    ).rejects.toThrow(HttpException);
  });

  it('debe rotar el refresh token y revocar toda la familia si se reutiliza uno revocado', async () => {
    const rawToken = hasher.generateOpaqueToken();
    const tokenHash = hasher.hashToken(rawToken);

    refreshRepo.findByTokenHash.mockResolvedValueOnce({
      id: 5,
      usuario_id: 1,
      token_hash: tokenHash,
      revoked: false,
      expires_at: new Date(Date.now() + 60_000),
    });
    usuarioRepo.findById.mockResolvedValue(
      new UsuarioDomain(
        1,
        'Ana',
        'ana@example.com',
        RolUsuario.USER,
        true,
        'hash',
        1,
      ),
    );

    const renovado = await authService.refresh(rawToken);
    expect(renovado.access_token).toBe('mocked-access-jwt-token');
    expect(refreshRepo.revokeToken).toHaveBeenCalledWith(5, expect.any(String));

    refreshRepo.findByTokenHash.mockResolvedValueOnce({
      id: 5,
      usuario_id: 1,
      token_hash: tokenHash,
      revoked: true,
      expires_at: new Date(Date.now() + 60_000),
    });

    await expect(authService.refresh(rawToken)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(refreshRepo.revokeAllForUser).toHaveBeenCalledWith(1);
  });
});

describe('AuthService - casos adicionales', () => {
  let service: AuthService;
  let usuarioRepo: any;
  let refreshRepo: any;
  let resetRepo: any;
  let hasher: PasswordHasher;
  let tokenService: any;

  beforeEach(() => {
    usuarioRepo = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      findByIdWithRelations: jest.fn(),
      save: jest.fn(),
      updatePasswordAndInvalidateSessions: jest.fn(),
    };

    refreshRepo = {
      createAndSave: jest.fn(),
      findByTokenHash: jest.fn(),
      revokeToken: jest.fn(),
      revokeAllForUser: jest.fn(),
    };

    resetRepo = {
      createAndSave: jest.fn(),
      findByJti: jest.fn(),
      markAsUsed: jest.fn(),
      invalidatePendingForUser: jest.fn(),
    };

    tokenService = {
      signAccessToken: jest.fn().mockReturnValue('access-token'),
      signRecoveryToken: jest.fn(),
      verifyRecoveryToken: jest.fn(),
    };

    hasher = new PasswordHasher();

    service = new AuthService(
      usuarioRepo,
      refreshRepo,
      resetRepo,
      hasher,
      tokenService,
    );
  });

  it('debe rechazar login cuando el usuario no existe', async () => {
    usuarioRepo.findByEmail.mockResolvedValue(null);

    await expect(
      service.login({
        email: 'inexistente@example.com',
        password: 'Password123456',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('debe rechazar login cuando la cuenta está inactiva', async () => {
    usuarioRepo.findByEmail.mockResolvedValue(
      new UsuarioDomain(
        1,
        'Ana',
        'ana@example.com',
        RolUsuario.USER,
        false,
        'hash',
        1,
      ),
    );

    await expect(
      service.login({
        email: 'ana@example.com',
        password: 'Password123456',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('debe rechazar refresh cuando no se proporciona token', async () => {
    await expect(service.refresh()).rejects.toThrow(UnauthorizedException);
    expect(refreshRepo.findByTokenHash).not.toHaveBeenCalled();
  });

  it('debe rechazar refresh cuando el token no existe', async () => {
    refreshRepo.findByTokenHash.mockResolvedValue(null);

    await expect(service.refresh('token-inexistente')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('debe revocar un refresh token expirado y rechazarlo', async () => {
    refreshRepo.findByTokenHash.mockResolvedValue({
      id: 8,
      usuario_id: 1,
      revoked: false,
      expires_at: new Date(Date.now() - 60_000),
    });

    await expect(service.refresh('token-expirado')).rejects.toThrow(
      UnauthorizedException,
    );

    expect(refreshRepo.revokeToken).toHaveBeenCalledWith(8);
  });

  it('debe rechazar refresh cuando el usuario está inactivo', async () => {
    refreshRepo.findByTokenHash.mockResolvedValue({
      id: 9,
      usuario_id: 1,
      revoked: false,
      expires_at: new Date(Date.now() + 60_000),
    });

    usuarioRepo.findById.mockResolvedValue(
      new UsuarioDomain(
        1,
        'Ana',
        'ana@example.com',
        RolUsuario.USER,
        false,
        'hash',
        1,
      ),
    );

    await expect(service.refresh('token-valido')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('debe devolver respuesta genérica al solicitar recuperación para correo inexistente', async () => {
    usuarioRepo.findByEmail.mockResolvedValue(null);

    const resultado = await service.solicitarRecuperacion({
      email: 'inexistente@example.com',
    });

    expect(resultado.message).toContain('Si el correo electrónico existe');
    expect(resultado).not.toHaveProperty('debug');
    expect(resetRepo.createAndSave).not.toHaveBeenCalled();
  });

  it('debe rechazar una cuarta solicitud de recuperación dentro de la ventana', async () => {
    usuarioRepo.findByEmail.mockResolvedValue(null);

    const dto = { email: 'ana@example.com' };

    await service.solicitarRecuperacion(dto);
    await service.solicitarRecuperacion(dto);
    await service.solicitarRecuperacion(dto);

    await expect(service.solicitarRecuperacion(dto)).rejects.toThrow(
      HttpException,
    );
  });

  it('debe rechazar el restablecimiento si el token ya fue utilizado', async () => {
    tokenService.verifyRecoveryToken.mockReturnValue({
      jti: 'jti-usado',
      sub: 1,
    });

    resetRepo.findByJti.mockResolvedValue({
      id: 3,
      usuario_id: 1,
      used: true,
      expires_at: new Date(Date.now() + 60_000),
    });

    await expect(
      service.restablecerPassword({
        token: 'token-recovery',
        new_password: 'NuevaPassword123',
      }),
    ).rejects.toThrow(UnauthorizedException);

    expect(
      usuarioRepo.updatePasswordAndInvalidateSessions,
    ).not.toHaveBeenCalled();
  });

  it('debe rechazar el restablecimiento cuando el usuario no existe', async () => {
    tokenService.verifyRecoveryToken.mockReturnValue({
      jti: 'jti-valido',
      sub: 99,
    });

    resetRepo.findByJti.mockResolvedValue({
      id: 4,
      usuario_id: 99,
      used: false,
      expires_at: new Date(Date.now() + 60_000),
    });

    usuarioRepo.findById.mockResolvedValue(null);

    await expect(
      service.restablecerPassword({
        token: 'token-recovery',
        new_password: 'NuevaPassword123',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('debe iniciar sesión correctamente y emitir un par de tokens', async () => {
    const hash = await hasher.hashPassword('ClaveCorrecta2026!');
    usuarioRepo.findByEmail.mockResolvedValue(
      new UsuarioDomain(
        1,
        'Ana',
        'ana@example.com',
        RolUsuario.USER,
        true,
        hash,
        1,
      ),
    );

    const resultado = await service.login({
      email: 'ANA@EXAMPLE.COM',
      password: 'ClaveCorrecta2026!',
    });

    expect(resultado.access_token).toBe('access-token');
    expect(resultado.refresh_token).toBeDefined();
    expect(resultado.token_type).toBe('Bearer');
    expect(resultado.usuario.email).toBe('ana@example.com');

    expect(tokenService.signAccessToken).toHaveBeenCalledWith({
      id: 1,
      email: 'ana@example.com',
      rol: RolUsuario.USER,
      token_version: 1,
    });

    expect(refreshRepo.createAndSave).toHaveBeenCalledWith(
      expect.objectContaining({
        usuario_id: 1,
        token_hash: expect.any(String),
        expires_at: expect.any(Date),
      }),
    );
  });

  it('debe restablecer la contraseña e invalidar las sesiones anteriores', async () => {
    tokenService.verifyRecoveryToken.mockReturnValue({
      jti: 'jti-valido',
      sub: 1,
    });

    resetRepo.findByJti.mockResolvedValue({
      id: 4,
      usuario_id: 1,
      used: false,
      expires_at: new Date(Date.now() + 60_000),
    });

    usuarioRepo.findById.mockResolvedValue(
      new UsuarioDomain(
        1,
        'Ana',
        'ana@example.com',
        RolUsuario.USER,
        true,
        'hash-anterior',
        1,
      ),
    );

    const resultado = await service.restablecerPassword({
      token: 'token-recovery',
      new_password: 'NuevaPassword2026!',
    });

    expect(resultado.message).toContain('restablecida exitosamente');
    expect(
      usuarioRepo.updatePasswordAndInvalidateSessions,
    ).toHaveBeenCalledWith(1, expect.stringContaining('$argon2id$'));
    expect(resetRepo.markAsUsed).toHaveBeenCalledWith(4);
    expect(resetRepo.invalidatePendingForUser).toHaveBeenCalledWith(1);
    expect(refreshRepo.revokeAllForUser).toHaveBeenCalledWith(1);
  });

  it('debe generar un enlace de recuperación para un usuario activo', async () => {
    usuarioRepo.findByEmail.mockResolvedValue(
      new UsuarioDomain(
        1,
        'Ana',
        'ana@example.com',
        RolUsuario.USER,
        true,
        'hash',
        1,
      ),
    );

    tokenService.signRecoveryToken.mockReturnValue({
      token: 'recovery-token',
      jti: 'jti-nuevo',
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });

    const resultado = await service.solicitarRecuperacion({
      email: 'ANA@EXAMPLE.COM',
    });

    expect(resultado.message).toContain('Si el correo electrónico existe');
    expect(resetRepo.createAndSave).toHaveBeenCalledWith({
      jti: 'jti-nuevo',
      usuario_id: 1,
      expires_at: expect.any(Date),
    });

    if (process.env.NODE_ENV !== 'production') {
      expect(resultado).toHaveProperty('debug.reset_token', 'recovery-token');
    }
  });

  it('debe rechazar la consulta del perfil cuando el usuario no existe', async () => {
    usuarioRepo.findByIdWithRelations.mockResolvedValue(null);

    await expect(service.obtenerPerfil(99)).rejects.toThrow(
      UnauthorizedException,
    );

    expect(usuarioRepo.findByIdWithRelations).toHaveBeenCalledWith(99);
  });

  it('debe cerrar sesión y revocar un refresh token activo', async () => {
    refreshRepo.findByTokenHash.mockResolvedValue({
      id: 15,
      revoked: false,
    });

    const resultado = await service.logout('refresh-activo');

    expect(resultado.message).toContain('cerrada correctamente');
    expect(refreshRepo.revokeToken).toHaveBeenCalledWith(15);
  });

  it('debe cerrar sesión sin revocar nuevamente un token ya revocado', async () => {
    refreshRepo.findByTokenHash.mockResolvedValue({
      id: 16,
      revoked: true,
    });

    await service.logout('refresh-revocado');

    expect(refreshRepo.revokeToken).not.toHaveBeenCalled();
  });

  it('debe cerrar sesión sin token de refresh', async () => {
    const resultado = await service.logout();

    expect(resultado.message).toContain('cerrada correctamente');
    expect(refreshRepo.findByTokenHash).not.toHaveBeenCalled();
    expect(refreshRepo.revokeToken).not.toHaveBeenCalled();
  });
});
