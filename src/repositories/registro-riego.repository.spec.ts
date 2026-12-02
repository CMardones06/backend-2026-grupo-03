import { RegistroRiegoRepository } from './registro-riego.repository';
import { RegistroRiego } from '../schemas/entities/registro-riego.entity';
import { RegistroRiegoDomain } from '../domain/registro-riego.domain';

describe('RegistroRiegoRepository', () => {
  let repository: RegistroRiegoRepository;

  let orm: {
    save: jest.Mock;
    findAndCount: jest.Mock;
    findOne: jest.Mock;
    delete: jest.Mock;
  };

  const crearEntidad = (datos: Partial<RegistroRiego> = {}): RegistroRiego =>
    ({
      id: 1,
      planta_id: 2,
      cantidad_ml: 250,
      fecha_riego: new Date('2026-01-10T10:00:00.000Z'),
      observaciones: 'Riego de prueba',
      planta: { id: 2, apodo: 'Mi planta' },
      ...datos,
    }) as RegistroRiego;

  const crearDominio = (id: number | null = 1) =>
    new RegistroRiegoDomain(
      id,
      2,
      250,
      new Date('2026-01-10T10:00:00.000Z'),
      'Riego de prueba',
    );

  beforeEach(() => {
    orm = {
      save: jest.fn(),
      findAndCount: jest.fn(),
      findOne: jest.fn(),
      delete: jest.fn(),
    };

    repository = new RegistroRiegoRepository(orm as any);
  });

  describe('save', () => {
    it('debe guardar el riego y devolverlo con su planta relacionada', async () => {
      orm.save.mockResolvedValue(crearEntidad());
      orm.findOne.mockResolvedValue(crearEntidad());

      const resultado = await repository.save(crearDominio());

      expect(orm.save).toHaveBeenCalledWith(
        expect.objectContaining({
          planta_id: 2,
          cantidad_ml: 250,
          observaciones: 'Riego de prueba',
        }),
      );
      expect(resultado).toBeInstanceOf(RegistroRiegoDomain);
      expect(resultado.id).toBe(1);
      expect(resultado.planta).toEqual({ id: 2, apodo: 'Mi planta' });
    });

    it('debe devolver el riego guardado si no recupera la relación', async () => {
      orm.save.mockResolvedValue(crearEntidad());
      orm.findOne.mockResolvedValue(null);

      const resultado = await repository.save(crearDominio());

      expect(resultado).toBeInstanceOf(RegistroRiegoDomain);
      expect(resultado.id).toBe(1);
      expect(resultado.planta).toEqual({ id: 2, apodo: 'Mi planta' });
    });

    it('debe guardar un riego nuevo sin id', async () => {
      orm.save.mockResolvedValue(crearEntidad({ id: 5 }));
      orm.findOne.mockResolvedValue(crearEntidad({ id: 5 }));

      const resultado = await repository.save(crearDominio(null));

      expect(orm.save.mock.calls[0][0]).not.toHaveProperty('id');
      expect(resultado.id).toBe(5);
    });
  });

  describe('findAndCountPaginated', () => {
    it('debe devolver los riegos y el total con su planta relacionada', async () => {
      orm.findAndCount.mockResolvedValue([[crearEntidad()], 1]);

      const [riegos, total] = await repository.findAndCountPaginated(10, 5);

      expect(total).toBe(1);
      expect(riegos).toHaveLength(1);
      expect(riegos[0]).toBeInstanceOf(RegistroRiegoDomain);
      expect(riegos[0].planta).toEqual({
        id: 2,
        apodo: 'Mi planta',
      });

      expect(orm.findAndCount).toHaveBeenCalledWith({
        take: 5,
        skip: 10,
        relations: { planta: true },
      });
    });

    it('debe devolver una lista vacía cuando no hay riegos', async () => {
      orm.findAndCount.mockResolvedValue([[], 0]);

      const [riegos, total] = await repository.findAndCountPaginated(0, 10);

      expect(riegos).toEqual([]);
      expect(total).toBe(0);
    });
  });

  describe('findByIdWithRelations', () => {
    it('debe devolver el riego con su planta relacionada', async () => {
      orm.findOne.mockResolvedValue(crearEntidad());

      const resultado = await repository.findByIdWithRelations(1);

      expect(resultado).toBeInstanceOf(RegistroRiegoDomain);
      expect(resultado?.id).toBe(1);
      expect(orm.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        relations: { planta: true },
      });
    });

    it('debe devolver null cuando el riego no existe', async () => {
      orm.findOne.mockResolvedValue(null);

      await expect(repository.findByIdWithRelations(99)).resolves.toBeNull();
    });
  });

  describe('remove', () => {
    it('debe eliminar el riego cuando tiene id', async () => {
      orm.delete.mockResolvedValue({ affected: 1 });

      await repository.remove(crearDominio(7));

      expect(orm.delete).toHaveBeenCalledWith(7);
    });

    it('no debe eliminar cuando el riego no tiene id', async () => {
      await repository.remove(crearDominio(null));

      expect(orm.delete).not.toHaveBeenCalled();
    });
  });
});
