import { RiegosController } from './riegos.controller';
import { RiegosService } from '../services/riegos.service';

describe('RiegosController', () => {
  let controller: RiegosController;
  let service: jest.Mocked<RiegosService>;

  beforeEach(() => {
    service = {
      crear: jest.fn(),
      obtenerTodos: jest.fn(),
      obtenerPorId: jest.fn(),
      actualizar: jest.fn(),
      eliminar: jest.fn(),
    } as unknown as jest.Mocked<RiegosService>;

    controller = new RiegosController(service);
  });

  it('debe delegar la creación al servicio', async () => {
    const dto = {
      planta_id: 1,
      cantidad_ml: 500,
      fecha: '2026-11-30',
    };

    const esperado = { id: 1, ...dto };
    service.crear.mockResolvedValue(esperado as any);

    await expect(controller.crear(dto as any)).resolves.toEqual(esperado);
    expect(service.crear).toHaveBeenCalledWith(dto);
  });

  it('debe delegar la consulta con página y límite', async () => {
    const esperado = {
      items: [{ id: 1, cantidad_ml: 500 }],
      total: 1,
      page: 2,
      limit: 5,
    };

    service.obtenerTodos.mockResolvedValue(esperado as any);

    await expect(
      controller.obtenerTodos({ page: 2, limit: 5 } as any),
    ).resolves.toEqual(esperado);

    expect(service.obtenerTodos).toHaveBeenCalledWith(2, 5);
  });

  it('debe delegar la búsqueda por identificador', async () => {
    const esperado = { id: 7, cantidad_ml: 300 };
    service.obtenerPorId.mockResolvedValue(esperado as any);

    await expect(controller.obtenerPorId(7)).resolves.toEqual(esperado);
    expect(service.obtenerPorId).toHaveBeenCalledWith(7);
  });

  it('debe delegar la actualización al servicio', async () => {
    const dto = { cantidad_ml: 750 };
    const esperado = { id: 4, ...dto };

    service.actualizar.mockResolvedValue(esperado as any);

    await expect(controller.actualizar(4, dto as any)).resolves.toEqual(
      esperado,
    );

    expect(service.actualizar).toHaveBeenCalledWith(4, dto);
  });

  it('debe transmitir el identificador y los datos de actualización', async () => {
    const dto = { planta_id: 3, cantidad_ml: 1000 };
    service.actualizar.mockResolvedValue({ id: 9, ...dto } as any);

    await controller.actualizar(9, dto as any);

    expect(service.actualizar).toHaveBeenCalledTimes(1);
    expect(service.actualizar).toHaveBeenCalledWith(9, dto);
  });

  it('debe delegar la eliminación al servicio', async () => {
    const esperado = { message: 'Riego eliminado exitosamente' };
    service.eliminar.mockResolvedValue(esperado as any);

    await expect(controller.eliminar(9)).resolves.toEqual(esperado);
    expect(service.eliminar).toHaveBeenCalledWith(9);
  });
});
