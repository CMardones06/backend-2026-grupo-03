import { BadRequestException, NotFoundException } from '@nestjs/common';
import { RiegosService } from './riegos.service';
import { RegistroRiegoRepository } from '../repositories/registro-riego.repository';
import { PlantaRepository } from '../repositories/planta.repository';
import { RegistroRiegoDomain } from '../domain/registro-riego.domain';
import { PlantaDomain, EstadoSalud } from '../domain/planta.domain';

describe('RiegosService', () => {
  let service: RiegosService;
  let riegoRepository: jest.Mocked<RegistroRiegoRepository>;
  let plantaRepository: jest.Mocked<PlantaRepository>;

  const planta = new PlantaDomain(
    1,
    'Mi Monstera',
    'Living',
    EstadoSalud.SALUDABLE,
  );

  const plantaMuerta = new PlantaDomain(
    2,
    'Planta muerta',
    'Terraza',
    EstadoSalud.MUERTA,
  );

  const riego = new RegistroRiegoDomain(
    10,
    1,
    500,
    new Date('2026-11-01T10:00:00.000Z'),
    'Riego de prueba',
    planta,
  );

  const crearDto = {
    planta_id: 1,
    cantidad_ml: 500,
    fecha_riego: '2026-11-01T10:00:00.000Z',
    observaciones: 'Riego de prueba',
  };

  beforeEach(() => {
    riegoRepository = {
      save: jest.fn(),
      findAndCountPaginated: jest.fn(),
      findByIdWithRelations: jest.fn(),
      remove: jest.fn(),
    } as unknown as jest.Mocked<RegistroRiegoRepository>;

    plantaRepository = {
      findById: jest.fn(),
    } as unknown as jest.Mocked<PlantaRepository>;

    service = new RiegosService(riegoRepository, plantaRepository);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('crear', () => {
    it('debe crear un registro de riego para una planta existente', async () => {
      plantaRepository.findById.mockResolvedValue(planta);
      riegoRepository.save.mockImplementation(async (data) => data);

      const resultado = await service.crear(crearDto);

      expect(plantaRepository.findById).toHaveBeenCalledWith(1);
      expect(riegoRepository.save).toHaveBeenCalledTimes(1);
      expect(resultado.planta_id).toBe(1);
      expect(resultado.cantidad_ml).toBe(500);
      expect(resultado.observaciones).toBe('Riego de prueba');
    });

    it('debe rechazar el riego si la planta no existe', async () => {
      plantaRepository.findById.mockResolvedValue(null);

      await expect(service.crear(crearDto)).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(riegoRepository.save).not.toHaveBeenCalled();
    });

    it('debe rechazar el riego si la planta tiene un ID nulo', async () => {
      const plantaSinId = new PlantaDomain(
        null,
        'Planta sin guardar',
        'Living',
        EstadoSalud.SALUDABLE,
      );

      plantaRepository.findById.mockResolvedValue(plantaSinId);

      await expect(service.crear(crearDto)).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(riegoRepository.save).not.toHaveBeenCalled();
    });

    it('debe rechazar el riego para una planta muerta', async () => {
      plantaRepository.findById.mockResolvedValue(plantaMuerta);

      await expect(
        service.crear({
          ...crearDto,
          planta_id: 2,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(riegoRepository.save).not.toHaveBeenCalled();
    });

    it('debe rechazar una fecha de riego futura', async () => {
      plantaRepository.findById.mockResolvedValue(planta);

      const fechaFutura = new Date(
        Date.now() + 24 * 60 * 60 * 1000,
      ).toISOString();

      await expect(
        service.crear({
          ...crearDto,
          fecha_riego: fechaFutura,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(riegoRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('obtenerTodos', () => {
    it('debe devolver los registros de riego paginados', async () => {
      riegoRepository.findAndCountPaginated.mockResolvedValue([[riego], 1]);

      const resultado = await service.obtenerTodos(1, 10);

      expect(riegoRepository.findAndCountPaginated).toHaveBeenCalledWith(0, 10);
      expect(resultado.total).toBe(1);
      expect(resultado.page).toBe(1);
      expect(resultado.lastPage).toBe(1);
      expect(resultado.data[0].cantidad_ml).toBe(500);
    });

    it('debe utilizar el límite predeterminado cuando se proporciona cero', async () => {
      riegoRepository.findAndCountPaginated.mockResolvedValue([[], 0]);

      const resultado = await service.obtenerTodos(1, 0);

      expect(riegoRepository.findAndCountPaginated).toHaveBeenCalledWith(0, 10);
      expect(resultado.lastPage).toBe(1);
    });
  });

  describe('obtenerPorId', () => {
    it('debe devolver un registro de riego existente', async () => {
      riegoRepository.findByIdWithRelations.mockResolvedValue(riego);

      const resultado = await service.obtenerPorId(10);

      expect(riegoRepository.findByIdWithRelations).toHaveBeenCalledWith(10);
      expect(resultado.id).toBe(10);
      expect(resultado.cantidad_ml).toBe(500);
      expect(resultado.planta_id).toBe(1);
    });

    it('debe lanzar NotFoundException si el registro no existe', async () => {
      riegoRepository.findByIdWithRelations.mockResolvedValue(null);

      await expect(service.obtenerPorId(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('actualizar', () => {
    it('debe actualizar la cantidad y las observaciones de un riego', async () => {
      const registroExistente = new RegistroRiegoDomain(
        10,
        1,
        500,
        new Date('2026-11-01T10:00:00.000Z'),
        'Observación anterior',
        planta,
      );

      riegoRepository.findByIdWithRelations.mockResolvedValue(
        registroExistente,
      );
      riegoRepository.save.mockImplementation(async (data) => data);

      const resultado = await service.actualizar(10, {
        cantidad_ml: 750,
        observaciones: 'Observación actualizada',
      });

      expect(riegoRepository.save).toHaveBeenCalledTimes(1);
      expect(resultado.cantidad_ml).toBe(750);
      expect(resultado.observaciones).toBe('Observación actualizada');
    });

    it('debe permitir cambiar la planta asociada', async () => {
      const registroExistente = new RegistroRiegoDomain(
        10,
        1,
        500,
        new Date('2026-11-01T10:00:00.000Z'),
        null,
        planta,
      );

      const nuevaPlanta = new PlantaDomain(
        3,
        'Nuevo cactus',
        'Terraza',
        EstadoSalud.SALUDABLE,
      );

      riegoRepository.findByIdWithRelations.mockResolvedValue(
        registroExistente,
      );
      plantaRepository.findById.mockResolvedValue(nuevaPlanta);
      riegoRepository.save.mockImplementation(async (data) => data);

      const resultado = await service.actualizar(10, {
        planta_id: 3,
      });

      expect(plantaRepository.findById).toHaveBeenCalledWith(3);
      expect(resultado.planta_id).toBe(3);
    });

    it('debe rechazar la actualización si el registro no existe', async () => {
      riegoRepository.findByIdWithRelations.mockResolvedValue(null);

      await expect(
        service.actualizar(99, { cantidad_ml: 750 }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(riegoRepository.save).not.toHaveBeenCalled();
    });

    it('debe rechazar el cambio a una planta inexistente', async () => {
      riegoRepository.findByIdWithRelations.mockResolvedValue(riego);
      plantaRepository.findById.mockResolvedValue(null);

      await expect(
        service.actualizar(10, { planta_id: 99 }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(riegoRepository.save).not.toHaveBeenCalled();
    });

    it('debe rechazar el cambio a una planta muerta', async () => {
      riegoRepository.findByIdWithRelations.mockResolvedValue(riego);
      plantaRepository.findById.mockResolvedValue(plantaMuerta);

      await expect(
        service.actualizar(10, { planta_id: 2 }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(riegoRepository.save).not.toHaveBeenCalled();
    });

    it('debe rechazar una fecha futura al actualizar', async () => {
      riegoRepository.findByIdWithRelations.mockResolvedValue(riego);

      const fechaFutura = new Date(
        Date.now() + 24 * 60 * 60 * 1000,
      ).toISOString();

      await expect(
        service.actualizar(10, { fecha_riego: fechaFutura }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(riegoRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('eliminar', () => {
    it('debe eliminar un registro de riego existente', async () => {
      riegoRepository.findByIdWithRelations.mockResolvedValue(riego);
      riegoRepository.remove.mockResolvedValue(undefined);

      const resultado = await service.eliminar(10);

      expect(riegoRepository.remove).toHaveBeenCalledWith(riego);
      expect(resultado.message).toContain('ha sido eliminado exitosamente');
    });

    it('debe lanzar NotFoundException si el registro no existe', async () => {
      riegoRepository.findByIdWithRelations.mockResolvedValue(null);

      await expect(service.eliminar(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(riegoRepository.remove).not.toHaveBeenCalled();
    });
  });
});
