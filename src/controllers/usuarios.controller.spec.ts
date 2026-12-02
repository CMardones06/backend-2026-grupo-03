import { UsuariosController } from './usuarios.controller';
import { UsuariosService } from '../services/usuarios.service';

describe('UsuariosController', () => {
  let controller: UsuariosController;
  let service: jest.Mocked<UsuariosService>;

  beforeEach(() => {
    service = {
      crear: jest.fn(),
      obtenerTodos: jest.fn(),
      obtenerPorId: jest.fn(),
      actualizar: jest.fn(),
      eliminar: jest.fn(),
    } as unknown as jest.Mocked<UsuariosService>;

    controller = new UsuariosController(service);
  });

  it('debe delegar la creación al servicio', async () => {
    const dto = {
      nombre: 'Usuario de prueba',
      email: 'prueba@example.com',
      password: 'Password123456',
      rol: 'user',
    };

    const esperado = { id: 1, ...dto };
    service.crear.mockResolvedValue(esperado as any);

    await expect(controller.crear(dto as any)).resolves.toEqual(esperado);
    expect(service.crear).toHaveBeenCalledWith(dto);
  });

  it('debe delegar la consulta de usuarios con sus filtros', async () => {
    const consulta = {
      pagina: 2,
      limite: 5,
      rol: 'user',
    };

    const esperado = {
      items: [{ id: 1, nombre: 'Usuario de prueba' }],
      total: 1,
    };

    service.obtenerTodos.mockResolvedValue(esperado as any);

    await expect(controller.obtenerTodos(consulta as any)).resolves.toEqual(
      esperado,
    );
    expect(service.obtenerTodos).toHaveBeenCalledWith(consulta);
  });

  it('debe delegar la búsqueda por identificador', async () => {
    const esperado = { id: 7, nombre: 'Usuario de prueba' };
    service.obtenerPorId.mockResolvedValue(esperado as any);

    await expect(controller.obtenerPorId(7)).resolves.toEqual(esperado);
    expect(service.obtenerPorId).toHaveBeenCalledWith(7);
  });

  it('debe delegar la actualización al servicio', async () => {
    const dto = { nombre: 'Nombre actualizado' };
    const esperado = { id: 4, ...dto };

    service.actualizar.mockResolvedValue(esperado as any);

    await expect(controller.actualizar(4, dto as any)).resolves.toEqual(
      esperado,
    );
    expect(service.actualizar).toHaveBeenCalledWith(4, dto);
  });

  it('debe transmitir el identificador y los datos al actualizar', async () => {
    const dto = { rol: 'admin', activo: false };
    service.actualizar.mockResolvedValue({ id: 9, ...dto } as any);

    await controller.actualizar(9, dto as any);

    expect(service.actualizar).toHaveBeenCalledTimes(1);
    expect(service.actualizar).toHaveBeenCalledWith(9, dto);
  });

  it('debe delegar la eliminación al servicio', async () => {
    const esperado = { message: 'Usuario eliminado exitosamente' };
    service.eliminar.mockResolvedValue(esperado as any);

    await expect(controller.eliminar(9)).resolves.toEqual(esperado);
    expect(service.eliminar).toHaveBeenCalledWith(9);
  });
});
