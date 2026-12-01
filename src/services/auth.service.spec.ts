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
