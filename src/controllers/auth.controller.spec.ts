import { AuthController } from './auth.controller';
import { AuthService } from '../services/auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  let service: jest.Mocked<AuthService>;
  let response: any;
  let request: any;

  beforeEach(() => {
    service = {
      registrar: jest.fn(),
      login: jest.fn(),
      obtenerPerfil: jest.fn(),
      refresh: jest.fn(),
      logout: jest.fn(),
      solicitarRecuperacion: jest.fn(),
      restablecerPassword: jest.fn(),
    } as unknown as jest.Mocked<AuthService>;

    response = {
      cookie: jest.fn(),
      clearCookie: jest.fn(),
    };

    request = {
      cookies: {},
      user: { id: 7 },
    };

    controller = new AuthController(service);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('debe delegar el registro al servicio', async () => {
    const dto = {
      nombre: 'Usuario',
      email: 'usuario@example.com',
      password: 'Password123456',
    };
    const esperado = { id: 1, nombre: 'Usuario' };

    service.registrar.mockResolvedValue(esperado as any);

    await expect(controller.registrar(dto as any)).resolves.toEqual(esperado);
    expect(service.registrar).toHaveBeenCalledWith(dto);
  });

  it('debe iniciar sesión, ocultar el refresh token y establecer la cookie', async () => {
    const dto = {
      email: 'usuario@example.com',
      password: 'Password123456',
    };

    service.login.mockResolvedValue({
      access_token: 'access-123',
      refresh_token: 'refresh-123',
      user: { id: 1 },
    } as any);

    const resultado = await controller.login(dto as any, response);

    expect(resultado).toEqual({
      access_token: 'access-123',
      user: { id: 1 },
    });
    expect(resultado).not.toHaveProperty('refresh_token');
    expect(service.login).toHaveBeenCalledWith(dto);
    expect(response.cookie).toHaveBeenCalledWith(
      'refresh_token',
      'refresh-123',
      expect.objectContaining({
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        path: '/auth',
      }),
    );
  });

  it('debe devolver el perfil del usuario autenticado', async () => {
    const esperado = { id: 7, nombre: 'Usuario' };
    service.obtenerPerfil.mockResolvedValue(esperado as any);

    await expect(controller.me(request)).resolves.toEqual(esperado);
    expect(service.obtenerPerfil).toHaveBeenCalledWith(7);
  });

  it('debe renovar tokens usando el refresh token del body', async () => {
    service.refresh.mockResolvedValue({
      access_token: 'access-nuevo',
      refresh_token: 'refresh-nuevo',
    } as any);

    const resultado = await controller.refresh(
      { refresh_token: 'refresh-body' } as any,
      request,
      response,
    );

    expect(service.refresh).toHaveBeenCalledWith('refresh-body');
    expect(resultado).toEqual({ access_token: 'access-nuevo' });
    expect(resultado).not.toHaveProperty('refresh_token');
    expect(response.cookie).toHaveBeenCalledWith(
      'refresh_token',
      'refresh-nuevo',
      expect.any(Object),
    );
  });

  it('debe obtener el refresh token de la cookie cuando no viene en el body', async () => {
    request.cookies.refresh_token = 'refresh-cookie';

    service.refresh.mockResolvedValue({
      access_token: 'access-renovado',
      refresh_token: 'refresh-rotado',
    } as any);

    await controller.refresh(undefined, request, response);

    expect(service.refresh).toHaveBeenCalledWith('refresh-cookie');
  });

  it('debe cerrar sesión usando el token del body y limpiar la cookie', async () => {
    const dto = { refresh_token: 'refresh-body' };
    const esperado = { message: 'Sesión cerrada' };
    service.logout.mockResolvedValue(esperado as any);

    await expect(
      controller.logout(dto as any, request, response),
    ).resolves.toEqual(esperado);

    expect(service.logout).toHaveBeenCalledWith('refresh-body');
    expect(response.clearCookie).toHaveBeenCalledWith(
      'refresh_token',
      expect.objectContaining({
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        path: '/auth',
      }),
    );
  });

  it('debe cerrar sesión usando la cookie como alternativa', async () => {
    request.cookies.refresh_token = 'refresh-cookie';
    service.logout.mockResolvedValue({ message: 'Sesión cerrada' } as any);

    await controller.logout(undefined, request, response);

    expect(service.logout).toHaveBeenCalledWith('refresh-cookie');
    expect(response.clearCookie).toHaveBeenCalled();
  });

  it('debe solicitar la recuperación de contraseña', async () => {
    const dto = { email: 'usuario@example.com' };
    const esperado = {
      message: 'Si existe la cuenta, recibirás instrucciones',
    };

    service.solicitarRecuperacion.mockResolvedValue(esperado as any);

    await expect(controller.forgotPassword(dto as any)).resolves.toEqual(
      esperado,
    );
    expect(service.solicitarRecuperacion).toHaveBeenCalledWith(dto);
  });

  it('debe restablecer la contraseña y limpiar la cookie', async () => {
    const dto = {
      token: 'recovery-token',
      new_password: 'NuevaPassword123',
    };
    const esperado = { message: 'Contraseña actualizada' };

    service.restablecerPassword.mockResolvedValue(esperado as any);

    await expect(
      controller.resetPassword(dto as any, response),
    ).resolves.toEqual(esperado);

    expect(service.restablecerPassword).toHaveBeenCalledWith(dto);
    expect(response.clearCookie).toHaveBeenCalledWith(
      'refresh_token',
      expect.any(Object),
    );
  });

  it('debe configurar secure en la cookie cuando NODE_ENV es production', async () => {
    const entornoOriginal = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    try {
      service.login.mockResolvedValue({
        access_token: 'access-prod',
        refresh_token: 'refresh-prod',
      } as any);

      await controller.login(
        { email: 'usuario@example.com', password: 'Password123456' } as any,
        response,
      );

      expect(response.cookie).toHaveBeenCalledWith(
        'refresh_token',
        'refresh-prod',
        expect.objectContaining({ secure: true }),
      );
    } finally {
      if (entornoOriginal === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = entornoOriginal;
      }
    }
  });

  it('debe preferir la cookie cuando el refresh token del body está vacío', async () => {
    request.cookies.refresh_token = 'refresh-cookie';

    service.refresh.mockResolvedValue({
      access_token: 'access-renovado',
      refresh_token: 'refresh-nuevo',
    } as any);

    await controller.refresh({ refresh_token: '' } as any, request, response);

    expect(service.refresh).toHaveBeenCalledWith('refresh-cookie');
  });

  it('debe delegar undefined cuando no existe refresh token en body ni cookie', async () => {
    service.refresh.mockResolvedValue({
      access_token: 'access-nuevo',
      refresh_token: 'refresh-nuevo',
    } as any);

    await controller.refresh(undefined, request, response);

    expect(service.refresh).toHaveBeenCalledWith(undefined);
  });

  it('debe configurar una duración de siete días para la cookie refresh', async () => {
    service.login.mockResolvedValue({
      access_token: 'access-123',
      refresh_token: 'refresh-123',
    } as any);

    await controller.login(
      { email: 'usuario@example.com', password: 'Password123456' } as any,
      response,
    );

    expect(response.cookie).toHaveBeenCalledWith(
      'refresh_token',
      'refresh-123',
      expect.objectContaining({
        maxAge: 7 * 24 * 60 * 60 * 1000,
      }),
    );
  });

  it('debe limpiar la cookie con secure true en producción', async () => {
    const entornoOriginal = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    try {
      service.logout.mockResolvedValue({ message: 'Sesión cerrada' } as any);

      await controller.logout(undefined, request, response);

      expect(response.clearCookie).toHaveBeenCalledWith(
        'refresh_token',
        expect.objectContaining({
          secure: true,
          httpOnly: true,
          sameSite: 'lax',
          path: '/auth',
        }),
      );
    } finally {
      if (entornoOriginal === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = entornoOriginal;
      }
    }
  });
});
