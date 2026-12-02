import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import { TokenService } from './token.service';

describe('TokenService', () => {
  let jwtService: JwtService;
  let tokenService: TokenService;

  const secret = 'clave-segura-para-pruebas-de-token-123456';

  beforeEach(() => {
    process.env.JWT_SECRET = secret;
    process.env.JWT_ACCESS_EXPIRES = '15m';
    process.env.JWT_RECOVERY_EXPIRES = '15m';

    jwtService = new JwtService({});
    tokenService = new TokenService(jwtService);
  });

  afterAll(() => {
    delete process.env.JWT_SECRET;
    delete process.env.JWT_ACCESS_EXPIRES;
    delete process.env.JWT_RECOVERY_EXPIRES;
  });

  it('debe generar un token de acceso con los datos del usuario', () => {
    const token = tokenService.signAccessToken({
      id: 10,
      email: 'usuario@test.com',
      rol: 'admin',
      token_version: 2,
    });

    expect(typeof token).toBe('string');

    const payload = tokenService.verifyAccessToken(token);

    expect(payload).toEqual(
      expect.objectContaining({
        sub: 10,
        email: 'usuario@test.com',
        rol: 'admin',
        ver: 2,
        type: 'access',
      }),
    );
  });

  it('debe rechazar un token de acceso inválido', () => {
    expect(() => tokenService.verifyAccessToken('token-invalido')).toThrow(
      UnauthorizedException,
    );
  });

  it('debe rechazar un token de acceso expirado', () => {
    const token = jwtService.sign(
      {
        sub: 10,
        email: 'usuario@test.com',
        rol: 'user',
        ver: 1,
        type: 'access',
      },
      {
        secret,
        algorithm: 'HS256',
        expiresIn: '-1s',
      },
    );

    expect(() => tokenService.verifyAccessToken(token)).toThrow(
      UnauthorizedException,
    );
  });

  it('debe rechazar un token cuyo propósito no sea access', () => {
    const token = jwtService.sign(
      {
        sub: 10,
        email: 'usuario@test.com',
        rol: 'user',
        ver: 1,
        type: 'recovery',
      },
      { secret, algorithm: 'HS256' },
    );

    expect(() => tokenService.verifyAccessToken(token)).toThrow(
      UnauthorizedException,
    );
  });

  it('debe generar un token de recuperación con identificador único y expiración', () => {
    const resultado = tokenService.signRecoveryToken(25);

    expect(resultado.token).toEqual(expect.any(String));
    expect(resultado.jti).toEqual(expect.any(String));
    expect(resultado.expiresAt).toBeInstanceOf(Date);
    expect(resultado.expiresAt.getTime()).toBeGreaterThan(Date.now());

    const payload = tokenService.verifyRecoveryToken(resultado.token);

    expect(payload).toEqual(
      expect.objectContaining({
        sub: 25,
        jti: resultado.jti,
        type: 'recovery',
      }),
    );
  });

  it('debe generar identificadores únicos para cada token de recuperación', () => {
    const primero = tokenService.signRecoveryToken(25);
    const segundo = tokenService.signRecoveryToken(25);

    expect(primero.jti).not.toBe(segundo.jti);
    expect(primero.token).not.toBe(segundo.token);
  });

  it('debe rechazar un token de recuperación inválido', () => {
    expect(() => tokenService.verifyRecoveryToken('token-invalido')).toThrow(
      UnauthorizedException,
    );
  });

  it('debe rechazar un token de recuperación expirado', () => {
    const token = jwtService.sign(
      {
        sub: 25,
        jti: 'identificador-prueba',
        type: 'recovery',
      },
      {
        secret,
        algorithm: 'HS256',
        expiresIn: '-1s',
      },
    );

    expect(() => tokenService.verifyRecoveryToken(token)).toThrow(
      UnauthorizedException,
    );
  });

  it('debe rechazar un token de acceso usado como token de recuperación', () => {
    const token = jwtService.sign(
      {
        sub: 10,
        email: 'usuario@test.com',
        rol: 'user',
        ver: 1,
        type: 'access',
      },
      { secret, algorithm: 'HS256' },
    );

    expect(() => tokenService.verifyRecoveryToken(token)).toThrow(
      UnauthorizedException,
    );
  });
});
