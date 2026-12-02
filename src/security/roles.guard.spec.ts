import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard, ROLES_KEY, Roles } from './roles.guard';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: jest.Mocked<Reflector>;

  const crearContexto = (user?: any): ExecutionContext => {
    const request = { user };
    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue(request),
      }),
    } as unknown as ExecutionContext;
  };

  beforeEach(() => {
    reflector = {
      getAllAndOverride: jest.fn(),
    } as any;

    guard = new RolesGuard(reflector);
  });

  it('debe permitir el acceso cuando no hay roles requeridos', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);

    expect(guard.canActivate(crearContexto())).toBe(true);
    expect(reflector.getAllAndOverride).toHaveBeenCalledWith(
      ROLES_KEY,
      expect.any(Array),
    );
  });

  it('debe permitir el acceso cuando la lista de roles está vacía', () => {
    reflector.getAllAndOverride.mockReturnValue([]);

    expect(guard.canActivate(crearContexto())).toBe(true);
  });

  it('debe permitir el acceso a un usuario con el rol requerido', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin']);

    expect(guard.canActivate(crearContexto({ id: 1, rol: 'admin' }))).toBe(
      true,
    );
  });

  it('debe rechazar el acceso cuando no existe un usuario', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin']);

    expect(() => guard.canActivate(crearContexto())).toThrow(
      ForbiddenException,
    );
  });

  it('debe rechazar el acceso cuando el rol no está autorizado', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin']);

    expect(() =>
      guard.canActivate(crearContexto({ id: 2, rol: 'user' })),
    ).toThrow(ForbiddenException);
  });

  it('debe aceptar uno de los roles permitidos', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin', 'moderator']);

    expect(guard.canActivate(crearContexto({ id: 3, rol: 'moderator' }))).toBe(
      true,
    );
  });

  it('debe definir correctamente el decorador Roles', () => {
    class ControladorPrueba {
      @Roles('admin', 'user')
      metodo(): void {}
    }

    expect(
      Reflect.getMetadata(ROLES_KEY, ControladorPrueba.prototype.metodo),
    ).toEqual(['admin', 'user']);
  });
});
