import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';
import { TokenService } from './token.service';
import { UsuarioRepository } from '../repositories/usuario.repository';

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let tokenService: jest.Mocked<TokenService>;
  let usuarioRepository: jest.Mocked<UsuarioRepository>;

  const usuario = {
    id: 1,
    email: 'usuario@test.com',
    rol: 'user',
    activo: true,
    token_version: 1,
  };

  const crearContexto = (authorization?: string): ExecutionContext => {
    const request: any = {
      headers: authorization ? { authorization } : {},
    };

    return {
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue(request),
      }),
    } as unknown as ExecutionContext;
  };

  beforeEach(() => {
    tokenService = {
      verifyAccessToken: jest.fn(),
    } as any;

    usuarioRepository = {
      findById: jest.fn(),
    } as any;

    guard = new JwtAuthGuard(tokenService, usuarioRepository);
  });

  it('debe rechazar una petición sin encabezado Authorization', async () => {
    await expect(guard.canActivate(crearContexto())).rejects.toThrow(
      UnauthorizedException,
    );

    expect(tokenService.verifyAccessToken).not.toHaveBeenCalled();
  });

  it('debe rechazar un encabezado que no utiliza Bearer', async () => {
    await expect(
      guard.canActivate(crearContexto('Basic abc123')),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('debe validar el token y adjuntar el usuario a la petición', async () => {
    tokenService.verifyAccessToken.mockReturnValue({
      sub: 1,
      email: usuario.email,
      rol: usuario.rol,
      ver: 1,
      type: 'access',
    });

    usuarioRepository.findById.mockResolvedValue(usuario as any);

    const context = crearContexto('Bearer token-valido');
    const request = context.switchToHttp().getRequest();

    await expect(guard.canActivate(context)).resolves.toBe(true);

    expect(tokenService.verifyAccessToken).toHaveBeenCalledWith('token-valido');
    expect(usuarioRepository.findById).toHaveBeenCalledWith(1);
    expect(request.user).toEqual({
      id: 1,
      email: usuario.email,
      rol: usuario.rol,
    });
  });

  it('debe rechazar un token inválido', async () => {
    tokenService.verifyAccessToken.mockImplementation(() => {
      throw new UnauthorizedException();
    });

    await expect(
      guard.canActivate(crearContexto('Bearer token-invalido')),
    ).rejects.toThrow(UnauthorizedException);

    expect(usuarioRepository.findById).not.toHaveBeenCalled();
  });

  it('debe rechazar una sesión cuyo usuario no existe', async () => {
    tokenService.verifyAccessToken.mockReturnValue({
      sub: 1,
      email: usuario.email,
      rol: usuario.rol,
      ver: 1,
      type: 'access',
    });

    usuarioRepository.findById.mockResolvedValue(null);

    await expect(
      guard.canActivate(crearContexto('Bearer token-valido')),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('debe rechazar una sesión de un usuario inactivo', async () => {
    tokenService.verifyAccessToken.mockReturnValue({
      sub: 1,
      email: usuario.email,
      rol: usuario.rol,
      ver: 1,
      type: 'access',
    });

    usuarioRepository.findById.mockResolvedValue({
      ...usuario,
      activo: false,
    } as any);

    await expect(
      guard.canActivate(crearContexto('Bearer token-valido')),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('debe rechazar una sesión con versión de token revocada', async () => {
    tokenService.verifyAccessToken.mockReturnValue({
      sub: 1,
      email: usuario.email,
      rol: usuario.rol,
      ver: 1,
      type: 'access',
    });

    usuarioRepository.findById.mockResolvedValue({
      ...usuario,
      token_version: 2,
    } as any);

    await expect(
      guard.canActivate(crearContexto('Bearer token-valido')),
    ).rejects.toThrow(UnauthorizedException);
  });
});
