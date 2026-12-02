import { NotFoundException } from '@nestjs/common';
import { EspeciesService } from './especies.service';
import { EspecieRepository } from '../repositories/especie.repository';
import { EspecieDomain } from '../domain/especie.domain';

describe('EspeciesService', () => {
  let service: EspeciesService;
  let repository: jest.Mocked<EspecieRepository>;

  const especie = new EspecieDomain(
    1,
    'Rosa',
    'Rosa gallica',
    'Europa',
    'Una rosa de prueba',
    [],
  );

  beforeEach(() => {
    repository = {
      save: jest.fn(),
      findAndCountPaginated: jest.fn(),
      findById: jest.fn(),
      findByIdWithRelations: jest.fn(),
      remove: jest.fn(),
    } as unknown as jest.Mocked<EspecieRepository>;

    service = new EspeciesService(repository);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('crear', () => {
    it('debe crear una especie y devolver su respuesta', async () => {
      repository.save.mockImplementation(async (data) => data);

      const resultado = await service.crear({
        nombre_comun: 'Rosa',
        nombre_cientifico: 'Rosa gallica',
        origen: 'Europa',
        descripcion: 'Una rosa de prueba',
      });

      expect(repository.save).toHaveBeenCalledTimes(1);
      expect(resultado).toEqual({
        id: null,
        nombre_comun: 'Rosa',
        nombre_cientifico: 'Rosa gallica',
        origen: 'Europa',
        descripcion: 'Una rosa de prueba',
      });
    });

    it('debe asignar descripción null cuando no se proporciona', async () => {
      repository.save.mockImplementation(async (data) => data);

      const resultado = await service.crear({
        nombre_comun: 'Rosa',
        nombre_cientifico: 'Rosa gallica',
        origen: 'Europa',
      });

      expect(resultado.descripcion).toBeNull();
    });
  });

  describe('obtenerTodas', () => {
    it('debe devolver especies paginadas', async () => {
      repository.findAndCountPaginated.mockResolvedValue([[especie], 1]);

      const resultado = await service.obtenerTodas(1, 10);

      expect(repository.findAndCountPaginated).toHaveBeenCalledWith(0, 10);
      expect(resultado).toEqual({
        data: [
          {
            id: 1,
            nombre_comun: 'Rosa',
            nombre_cientifico: 'Rosa gallica',
            origen: 'Europa',
            descripcion: 'Una rosa de prueba',
            plantas: [],
          },
        ],
        total: 1,
        page: 1,
        lastPage: 1,
      });
    });

    it('debe utilizar valores predeterminados cuando el límite es inválido', async () => {
      repository.findAndCountPaginated.mockResolvedValue([[], 0]);

      const resultado = await service.obtenerTodas(1, 0);

      expect(repository.findAndCountPaginated).toHaveBeenCalledWith(0, 10);
      expect(resultado.lastPage).toBe(1);
    });
  });

  describe('obtenerPorId', () => {
    it('debe devolver una especie existente', async () => {
      repository.findByIdWithRelations.mockResolvedValue(especie);

      const resultado = await service.obtenerPorId(1);

      expect(repository.findByIdWithRelations).toHaveBeenCalledWith(1);
      expect(resultado.nombre_comun).toBe('Rosa');
      expect(resultado.plantas).toEqual([]);
    });

    it('debe lanzar NotFoundException si la especie no existe', async () => {
      repository.findByIdWithRelations.mockResolvedValue(null);

      await expect(service.obtenerPorId(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('actualizar', () => {
    it('debe actualizar una especie existente', async () => {
      repository.findByIdWithRelations.mockResolvedValue(
        new EspecieDomain(1, 'Rosa', 'Rosa gallica', 'Europa'),
      );
      repository.save.mockImplementation(async (data) => data);

      const resultado = await service.actualizar(1, {
        nombre_comun: 'Rosa nueva',
      });

      expect(repository.save).toHaveBeenCalledTimes(1);
      expect(resultado.nombre_comun).toBe('Rosa nueva');
    });

    it('debe lanzar NotFoundException si la especie no existe', async () => {
      repository.findByIdWithRelations.mockResolvedValue(null);

      await expect(
        service.actualizar(99, { nombre_comun: 'Rosa nueva' }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(repository.save).not.toHaveBeenCalled();
    });
  });

  describe('eliminar', () => {
    it('debe eliminar una especie existente', async () => {
      repository.findByIdWithRelations.mockResolvedValue(especie);
      repository.remove.mockResolvedValue(undefined);

      const resultado = await service.eliminar(1);

      expect(repository.remove).toHaveBeenCalledWith(especie);
      expect(resultado.message).toContain('ha sido eliminada exitosamente');
    });

    it('debe lanzar NotFoundException si la especie no existe', async () => {
      repository.findByIdWithRelations.mockResolvedValue(null);

      await expect(service.eliminar(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(repository.remove).not.toHaveBeenCalled();
    });
  });
});
