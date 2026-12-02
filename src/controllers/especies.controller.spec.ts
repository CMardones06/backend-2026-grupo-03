import { EspeciesController } from './especies.controller';
import { EspeciesService } from '../services/especies.service';

describe('EspeciesController', () => {
  let controller: EspeciesController;
  let service: jest.Mocked<EspeciesService>;

  beforeEach(() => {
    service = {
      crear: jest.fn(),
      obtenerTodas: jest.fn(),
      obtenerPorId: jest.fn(),
      actualizar: jest.fn(),
      eliminar: jest.fn(),
    } as unknown as jest.Mocked<EspeciesService>;

    controller = new EspeciesController(service);
  });

  describe('crear', () => {
    it('debe delegar la creación al servicio', async () => {
      const dto = {
        nombre_comun: 'Rosa',
        nombre_cientifico: 'Rosa rubiginosa',
        origen: 'Europa',
        descripcion: 'Planta ornamental',
      };

      const esperado = { id: 1, ...dto };
      service.crear.mockResolvedValue(esperado as any);

      await expect(controller.crear(dto as any)).resolves.toEqual(esperado);
      expect(service.crear).toHaveBeenCalledWith(dto);
    });
  });

  describe('obtenerTodas', () => {
    it('debe delegar la consulta con página y límite', async () => {
      const esperado = {
        items: [{ id: 1, nombre_comun: 'Rosa' }],
        total: 1,
        page: 1,
        limit: 10,
      };

      service.obtenerTodas.mockResolvedValue(esperado as any);

      await expect(
        controller.obtenerTodas({ page: 1, limit: 10 } as any),
      ).resolves.toEqual(esperado);

      expect(service.obtenerTodas).toHaveBeenCalledWith(1, 10);
    });

    it('debe transmitir los valores de paginación recibidos', async () => {
      service.obtenerTodas.mockResolvedValue({ items: [], total: 0 } as any);

      await controller.obtenerTodas({ page: 3, limit: 5 } as any);

      expect(service.obtenerTodas).toHaveBeenCalledWith(3, 5);
    });
  });

  describe('obtenerPorId', () => {
    it('debe delegar la búsqueda por identificador', async () => {
      const esperado = { id: 7, nombre_comun: 'Lavanda' };
      service.obtenerPorId.mockResolvedValue(esperado as any);

      await expect(controller.obtenerPorId(7)).resolves.toEqual(esperado);
      expect(service.obtenerPorId).toHaveBeenCalledWith(7);
    });
  });

  describe('actualizar', () => {
    it('debe delegar el identificador y los datos de actualización', async () => {
      const dto = { nombre_comun: 'Rosa actualizada' };
      const esperado = { id: 4, ...dto };

      service.actualizar.mockResolvedValue(esperado as any);

      await expect(controller.actualizar(4, dto as any)).resolves.toEqual(
        esperado,
      );

      expect(service.actualizar).toHaveBeenCalledWith(4, dto);
    });
  });

  describe('eliminar', () => {
    it('debe delegar la eliminación al servicio', async () => {
      const esperado = { message: 'Especie eliminada exitosamente' };
      service.eliminar.mockResolvedValue(esperado as any);

      await expect(controller.eliminar(9)).resolves.toEqual(esperado);
      expect(service.eliminar).toHaveBeenCalledWith(9);
    });
  });
});
