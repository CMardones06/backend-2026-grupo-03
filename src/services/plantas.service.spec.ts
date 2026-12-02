import { NotFoundException } from '@nestjs/common';
import { PlantasService } from './plantas.service';
import { PlantaRepository } from '../repositories/planta.repository';
import { EspecieRepository } from '../repositories/especie.repository';
import { UsuarioRepository } from '../repositories/usuario.repository';
import { PlantaDomain, EstadoSalud } from '../domain/planta.domain';
import { EspecieDomain } from '../domain/especie.domain';

describe('PlantasService', () => {
  let service: PlantasService;
  let plantaRepository: jest.Mocked<PlantaRepository>;
  let especieRepository: jest.Mocked<EspecieRepository>;
  let usuarioRepository: jest.Mocked<UsuarioRepository>;

  const especie = new EspecieDomain(
    1,
    'Monstera',
    'Monstera deliciosa',
    'América tropical',
  );

  const usuario = {
    id: 2,
    nombre: 'Usuario de prueba',
    email: 'usuario@example.com',
  };

  const planta = new PlantaDomain(
    10,
    'Mi Monstera',
    'Living',
    EstadoSalud.SALUDABLE,
    '2026-11-01',
    1,
    2,
    especie,
    usuario,
    [],
  );

  const crearDto = {
    apodo: 'Mi Monstera',
    ubicacion: 'Living',
    fecha_adquisicion: '2026-11-01',
    especie_id: 1,
    usuario_id: 2,
  };

  beforeEach(() => {
    plantaRepository = {
      save: jest.fn(),
      findAndCountPaginated: jest.fn(),
      findById: jest.fn(),
      findByIdWithRelations: jest.fn(),
      remove: jest.fn(),
    } as unknown as jest.Mocked<PlantaRepository>;

    especieRepository = {
      findById: jest.fn(),
    } as unknown as jest.Mocked<EspecieRepository>;

    usuarioRepository = {
      findById: jest.fn(),
    } as unknown as jest.Mocked<UsuarioRepository>;

    service = new PlantasService(
      plantaRepository,
      especieRepository,
      usuarioRepository,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('crear', () => {
    it('debe crear una planta con especie y usuario existentes', async () => {
      especieRepository.findById.mockResolvedValue(especie);
      usuarioRepository.findById.mockResolvedValue(usuario as any);
      plantaRepository.save.mockImplementation(async (data) => data);

      const resultado = await service.crear(crearDto);

      expect(especieRepository.findById).toHaveBeenCalledWith(1);
      expect(usuarioRepository.findById).toHaveBeenCalledWith(2);
      expect(plantaRepository.save).toHaveBeenCalledTimes(1);
      expect(resultado.apodo).toBe('Mi Monstera');
      expect(resultado.especie_id).toBe(1);
      expect(resultado.usuario_id).toBe(2);
    });

    it('debe utilizar el estado saludable por defecto', async () => {
      especieRepository.findById.mockResolvedValue(especie);
      usuarioRepository.findById.mockResolvedValue(usuario as any);
      plantaRepository.save.mockImplementation(async (data) => data);

      const resultado = await service.crear(crearDto);

      expect(resultado.estado_salud).toBe(EstadoSalud.SALUDABLE);
    });

    it('debe lanzar NotFoundException si la especie no existe', async () => {
      especieRepository.findById.mockResolvedValue(null);

      await expect(service.crear(crearDto)).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(usuarioRepository.findById).not.toHaveBeenCalled();
      expect(plantaRepository.save).not.toHaveBeenCalled();
    });

    it('debe lanzar NotFoundException si el usuario no existe', async () => {
      especieRepository.findById.mockResolvedValue(especie);
      usuarioRepository.findById.mockResolvedValue(null);

      await expect(service.crear(crearDto)).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(plantaRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('obtenerTodas', () => {
    it('debe devolver plantas paginadas', async () => {
      plantaRepository.findAndCountPaginated.mockResolvedValue([[planta], 1]);

      const resultado = await service.obtenerTodas(1, 10);

      expect(plantaRepository.findAndCountPaginated).toHaveBeenCalledWith(
        0,
        10,
      );
      expect(resultado.total).toBe(1);
      expect(resultado.page).toBe(1);
      expect(resultado.lastPage).toBe(1);
      expect(resultado.data[0].apodo).toBe('Mi Monstera');
    });

    it('debe utilizar el límite predeterminado si se proporciona cero', async () => {
      plantaRepository.findAndCountPaginated.mockResolvedValue([[], 0]);

      const resultado = await service.obtenerTodas(1, 0);

      expect(plantaRepository.findAndCountPaginated).toHaveBeenCalledWith(
        0,
        10,
      );
      expect(resultado.lastPage).toBe(1);
    });
  });

  describe('obtenerPorId', () => {
    it('debe devolver una planta existente', async () => {
      plantaRepository.findByIdWithRelations.mockResolvedValue(planta);

      const resultado = await service.obtenerPorId(10);

      expect(plantaRepository.findByIdWithRelations).toHaveBeenCalledWith(10);
      expect(resultado.apodo).toBe('Mi Monstera');
      expect(resultado.especie_id).toBe(1);
      expect(resultado.usuario_id).toBe(2);
    });

    it('debe lanzar NotFoundException si la planta no existe', async () => {
      plantaRepository.findByIdWithRelations.mockResolvedValue(null);

      await expect(service.obtenerPorId(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('actualizar', () => {
    it('debe actualizar los datos de una planta existente', async () => {
      const plantaExistente = new PlantaDomain(
        10,
        'Mi Monstera',
        'Living',
        EstadoSalud.SALUDABLE,
        '2026-11-01',
        1,
        2,
        especie,
        usuario,
      );

      plantaRepository.findByIdWithRelations.mockResolvedValue(plantaExistente);
      plantaRepository.save.mockImplementation(async (data) => data);

      const resultado = await service.actualizar(10, {
        apodo: 'Monstera actualizada',
        ubicacion: 'Terraza',
      });

      expect(plantaRepository.save).toHaveBeenCalledTimes(1);
      expect(resultado.apodo).toBe('Monstera actualizada');
      expect(resultado.ubicacion).toBe('Terraza');
    });

    it('debe permitir cambiar la especie y el usuario', async () => {
      const plantaExistente = new PlantaDomain(
        10,
        'Mi Monstera',
        'Living',
        EstadoSalud.SALUDABLE,
        '2026-11-01',
        1,
        2,
        especie,
        usuario,
      );

      const nuevaEspecie = new EspecieDomain(
        3,
        'Cactus',
        'Cactaceae',
        'América',
      );

      const nuevoUsuario = {
        id: 4,
        nombre: 'Nuevo usuario',
        email: 'nuevo@example.com',
      };

      plantaRepository.findByIdWithRelations.mockResolvedValue(plantaExistente);
      especieRepository.findById.mockResolvedValue(nuevaEspecie);
      usuarioRepository.findById.mockResolvedValue(nuevoUsuario as any);
      plantaRepository.save.mockImplementation(async (data) => data);

      const resultado = await service.actualizar(10, {
        especie_id: 3,
        usuario_id: 4,
      });

      expect(especieRepository.findById).toHaveBeenCalledWith(3);
      expect(usuarioRepository.findById).toHaveBeenCalledWith(4);
      expect(resultado.especie_id).toBe(3);
      expect(resultado.usuario_id).toBe(4);
    });

    it('debe lanzar NotFoundException si la planta no existe', async () => {
      plantaRepository.findByIdWithRelations.mockResolvedValue(null);

      await expect(
        service.actualizar(99, { apodo: 'Nuevo apodo' }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(plantaRepository.save).not.toHaveBeenCalled();
    });

    it('debe rechazar una especie inexistente al actualizar', async () => {
      plantaRepository.findByIdWithRelations.mockResolvedValue(planta);
      especieRepository.findById.mockResolvedValue(null);

      await expect(
        service.actualizar(10, { especie_id: 99 }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(plantaRepository.save).not.toHaveBeenCalled();
    });

    it('debe rechazar un usuario inexistente al actualizar', async () => {
      plantaRepository.findByIdWithRelations.mockResolvedValue(planta);
      usuarioRepository.findById.mockResolvedValue(null);

      await expect(
        service.actualizar(10, { usuario_id: 99 }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(plantaRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('eliminar', () => {
    it('debe eliminar una planta existente', async () => {
      plantaRepository.findByIdWithRelations.mockResolvedValue(planta);
      plantaRepository.remove.mockResolvedValue(undefined);

      const resultado = await service.eliminar(10);

      expect(plantaRepository.remove).toHaveBeenCalledWith(planta);
      expect(resultado.message).toContain('ha sido eliminada exitosamente');
    });

    it('debe lanzar NotFoundException si la planta no existe', async () => {
      plantaRepository.findByIdWithRelations.mockResolvedValue(null);

      await expect(service.eliminar(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(plantaRepository.remove).not.toHaveBeenCalled();
    });
  });
});
