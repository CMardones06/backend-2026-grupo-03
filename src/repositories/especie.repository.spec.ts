import { EspecieRepository } from './especie.repository';
import { Especie } from '../schemas/entities/especie.entity';
import { EspecieDomain } from '../domain/especie.domain';

describe('EspecieRepository', () => {
  let repository: EspecieRepository;

  let orm: {
    save: jest.Mock;
    findAndCount: jest.Mock;
    findOneBy: jest.Mock;
    findOne: jest.Mock;
    delete: jest.Mock;
  };

  const crearEntidad = (datos: Partial<Especie> = {}): Especie =>
    ({
      id: 1,
      nombre_comun: 'Rosa',
      nombre_cientifico: 'Rosa rubiginosa',
      origen: 'Europa',
      descripcion: 'Planta ornamental',
      plantas: [],
      ...datos,
    }) as Especie;

  const crearDominio = (id: number | null = 1) =>
    new EspecieDomain(
      id,
      'Rosa',
      'Rosa rubiginosa',
      'Europa',
      'Planta ornamental',
      [],
    );

  beforeEach(() => {
    orm = {
      save: jest.fn(),
      findAndCount: jest.fn(),
      findOneBy: jest.fn(),
      findOne: jest.fn(),
      delete: jest.fn(),
    };

    repository = new EspecieRepository(orm as any);
  });

  describe('save', () => {
    it('debe guardar una especie y devolverla como dominio', async () => {
      orm.save.mockResolvedValue(crearEntidad());

      const resultado = await repository.save(crearDominio());

      expect(orm.save).toHaveBeenCalledWith(
        expect.objectContaining({
          nombre_comun: 'Rosa',
          nombre_cientifico: 'Rosa rubiginosa',
          origen: 'Europa',
        }),
      );

      expect(resultado).toBeInstanceOf(EspecieDomain);
      expect(resultado.id).toBe(1);
    });

    it('debe permitir guardar una especie nueva sin id', async () => {
      orm.save.mockResolvedValue(crearEntidad({ id: 5 }));

      const resultado = await repository.save(crearDominio(null));

      expect(orm.save.mock.calls[0][0]).not.toHaveProperty('id');
      expect(resultado.id).toBe(5);
    });
  });

  describe('findAndCountPaginated', () => {
    it('debe devolver especies y total respetando paginación y relaciones', async () => {
      orm.findAndCount.mockResolvedValue([
        [crearEntidad({ plantas: [{ id: 10 }] })],
        1,
      ]);

      const [especies, total] = await repository.findAndCountPaginated(10, 5);

      expect(total).toBe(1);
      expect(especies).toHaveLength(1);
      expect(especies[0]).toBeInstanceOf(EspecieDomain);
      expect(especies[0].plantas).toEqual([{ id: 10 }]);

      expect(orm.findAndCount).toHaveBeenCalledWith({
        take: 5,
        skip: 10,
        relations: { plantas: true },
      });
    });

    it('debe devolver una lista vacía cuando no hay especies', async () => {
      orm.findAndCount.mockResolvedValue([[], 0]);

      const [especies, total] = await repository.findAndCountPaginated(0, 10);

      expect(especies).toEqual([]);
      expect(total).toBe(0);
    });
  });

  describe('findById', () => {
    it('debe devolver la especie encontrada', async () => {
      orm.findOneBy.mockResolvedValue(crearEntidad());

      const resultado = await repository.findById(1);

      expect(resultado).toBeInstanceOf(EspecieDomain);
      expect(resultado?.nombre_comun).toBe('Rosa');
      expect(orm.findOneBy).toHaveBeenCalledWith({ id: 1 });
    });

    it('debe devolver null cuando no existe', async () => {
      orm.findOneBy.mockResolvedValue(null);

      await expect(repository.findById(99)).resolves.toBeNull();
    });
  });

  describe('findByIdWithRelations', () => {
    it('debe devolver la especie incluyendo sus plantas', async () => {
      orm.findOne.mockResolvedValue(crearEntidad({ plantas: [{ id: 20 }] }));

      const resultado = await repository.findByIdWithRelations(1);

      expect(resultado?.plantas).toEqual([{ id: 20 }]);

      expect(orm.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        relations: { plantas: true },
      });
    });

    it('debe devolver null cuando no encuentra la especie', async () => {
      orm.findOne.mockResolvedValue(null);

      await expect(repository.findByIdWithRelations(99)).resolves.toBeNull();
    });
  });

  describe('remove', () => {
    it('debe eliminar la especie cuando tiene id', async () => {
      orm.delete.mockResolvedValue({ affected: 1 });

      await repository.remove(crearDominio(7));

      expect(orm.delete).toHaveBeenCalledWith(7);
    });

    it('no debe eliminar cuando la especie no tiene id', async () => {
      await repository.remove(crearDominio(null));

      expect(orm.delete).not.toHaveBeenCalled();
    });
  });
});
