import { PlantasController } from './plantas.controller';
import { PlantasService } from '../services/plantas.service';

describe('PlantasController', () => {
  let controller: PlantasController;
  let service: jest.Mocked<PlantasService>;

  beforeEach(() => {
    service = {
      crear: jest.fn(),
      obtenerTodas: jest.fn(),
      obtenerPorId: jest.fn(),
      actualizar: jest.fn(),
      eliminar: jest.fn(),
    } as unknown as jest.Mocked<PlantasService>;

    controller = new PlantasController(service);
  });

  it('debe delegar la creación al servicio', async () => {
    const dto = {
      nombre: 'Mi planta',
      especie_id: 1,
      usuario_id: 1,
      fecha_adquisicion: '2026-11-30',
    };

    const esperado = { id: 1, ...dto };
    service.crear.mockResolvedValue(esperado as any);

    await expect(controller.crear(dto as any)).resolves.toEqual(esperado);
    expect(service.crear).toHaveBeenCalledWith(dto);
  });

  it('debe delegar la consulta con página y límite', async () => {
    const esperado = {
      items: [{ id: 1, nombre: 'Mi planta' }],
      total: 1,
      page: 2,
      limit: 5,
    };

    service.obtenerTodas.mockResolvedValue(esperado as any);

    await expect(
      controller.obtenerTodas({ page: 2, limit: 5 } as any),
    ).resolves.toEqual(esperado);

    expect(service.obtenerTodas).toHaveBeenCalledWith(2, 5);
  });

  it('debe delegar la búsqueda por identificador', async () => {
    const esperado = { id: 7, nombre: 'Mi planta' };
    service.obtenerPorId.mockResolvedValue(esperado as any);

    await expect(controller.obtenerPorId(7)).resolves.toEqual(esperado);
    expect(service.obtenerPorId).toHaveBeenCalledWith(7);
  });

  it('debe delegar la actualización al servicio', async () => {
    const dto = { estado_salud: 'Saludable' };
    const esperado = { id: 4, ...dto };

    service.actualizar.mockResolvedValue(esperado as any);

    await expect(controller.actualizar(4, dto as any)).resolves.toEqual(
      esperado,
    );

    expect(service.actualizar).toHaveBeenCalledWith(4, dto);
  });

  it('debe transmitir el identificador y los datos de actualización', async () => {
    const dto = { nombre: 'Planta actualizada', especie_id: 3 };
    service.actualizar.mockResolvedValue({ id: 9, ...dto } as any);

    await controller.actualizar(9, dto as any);

    expect(service.actualizar).toHaveBeenCalledTimes(1);
    expect(service.actualizar).toHaveBeenCalledWith(9, dto);
  });

  it('debe delegar la eliminación al servicio', async () => {
    const esperado = { message: 'Planta eliminada exitosamente' };
    service.eliminar.mockResolvedValue(esperado as any);

    await expect(controller.eliminar(9)).resolves.toEqual(esperado);
    expect(service.eliminar).toHaveBeenCalledWith(9);
  });
});
