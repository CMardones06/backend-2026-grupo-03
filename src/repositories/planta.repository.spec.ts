import { PlantaRepository } from './planta.repository';
import { Planta } from '../schemas/entities/planta.entity';
import { PlantaDomain, EstadoSalud } from '../domain/planta.domain';

describe('PlantaRepository', () => {
  let repository: PlantaRepository;

  let orm: {
    save: jest.Mock;
    findAndCount: jest.Mock;
    findOne: jest.Mock;
    findOneBy: jest.Mock;
    delete: jest.Mock;
  };

  const crearEntidad = (datos: Partial<Planta> = {}): Planta =>
    ({
      id: 1,
      apodo: 'Mi planta',
      ubicacion: 'Jardín',
      estado_salud: EstadoSalud.SALUDABLE,
      fecha_adquisicion: '2026-01-10',
      especie_id: 2,
      usuario_id: 3,
      especie: { id: 2, nombre_comun: 'Rosa' },
      usuario: { id: 3, nombre: 'Usuario', email: 'usuario@test.com' },
      riegos: [{ id: 10 }],
      ...datos,
    }) as Planta;

  const crearDominio = (id: number | null = 1) =>
    new PlantaDomain(
      id,
      'Mi planta',
      'Jardín',
      EstadoSalud.SALUDABLE,
      '2026-01-10',
      2,
      3,
    );

  beforeEach(() => {
    orm = {
      save: jest.fn(),
      findAndCount: jest.fn(),
      findOne: jest.fn(),
      findOneBy: jest.fn(),
      delete: jest.fn(),
    };

    repository = new PlantaRepository(orm as any);
  });

  describe('save', () => {
    it('debe guardar la planta y devolverla con sus relaciones', async () => {
      orm.save.mockResolvedValue(crearEntidad());
      orm.findOne.mockResolvedValue(crearEntidad());

      const resultado = await repository.save(crearDominio());

      expect(orm.save).toHaveBeenCalledWith(
        expect.objectContaining({
          apodo: 'Mi planta',
          ubicacion: 'Jardín',
          especie_id: 2,
          usuario_id: 3,
        }),
      );
      expect(resultado).toBeInstanceOf(PlantaDomain);
      expect(resultado.id).toBe(1);
      expect(resultado.especie).toEqual({
        id: 2,
        nombre_comun: 'Rosa',
      });
      expect(resultado.riegos).toEqual([{ id: 10 }]);
    });

    it('debe devolver la planta guardada si no recupera las relaciones', async () => {
      orm.save.mockResolvedValue(crearEntidad());
      orm.findOne.mockResolvedValue(null);

      const resultado = await repository.save(crearDominio());

      expect(resultado).toBeInstanceOf(PlantaDomain);
      expect(resultado.id).toBe(1);
    });

    it('debe guardar una planta nueva sin id', async () => {
      orm.save.mockResolvedValue(crearEntidad({ id: 5 }));
      orm.findOne.mockResolvedValue(crearEntidad({ id: 5 }));

      const resultado = await repository.save(crearDominio(null));

      expect(orm.save.mock.calls[0][0]).not.toHaveProperty('id');
      expect(resultado.id).toBe(5);
    });
  });

  describe('findAndCountPaginated', () => {
    it('debe devolver plantas y total con sus relaciones', async () => {
      orm.findAndCount.mockResolvedValue([[crearEntidad()], 1]);

      const [plantas, total] = await repository.findAndCountPaginated(10, 5);

      expect(total).toBe(1);
      expect(plantas).toHaveLength(1);
      expect(plantas[0]).toBeInstanceOf(PlantaDomain);

      expect(orm.findAndCount).toHaveBeenCalledWith({
        take: 5,
        skip: 10,
        relations: {
          especie: true,
          usuario: true,
          riegos: true,
        },
      });
    });

    it('debe devolver una lista vacía cuando no hay plantas', async () => {
      orm.findAndCount.mockResolvedValue([[], 0]);

      const [plantas, total] = await repository.findAndCountPaginated(0, 10);

      expect(plantas).toEqual([]);
      expect(total).toBe(0);
    });
  });

  describe('findByIdWithRelations', () => {
    it('debe devolver la planta con especie, usuario y riegos', async () => {
      orm.findOne.mockResolvedValue(crearEntidad());

      const resultado = await repository.findByIdWithRelations(1);

      expect(resultado).toBeInstanceOf(PlantaDomain);
      expect(resultado?.id).toBe(1);
      expect(orm.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        relations: {
          especie: true,
          usuario: true,
          riegos: true,
        },
      });
    });

    it('debe devolver null cuando la planta no existe', async () => {
      orm.findOne.mockResolvedValue(null);

      await expect(repository.findByIdWithRelations(99)).resolves.toBeNull();
    });
  });

  describe('findById', () => {
    it('debe devolver la planta encontrada', async () => {
      orm.findOneBy.mockResolvedValue(crearEntidad());

      const resultado = await repository.findById(1);

      expect(resultado).toBeInstanceOf(PlantaDomain);
      expect(resultado?.apodo).toBe('Mi planta');
      expect(orm.findOneBy).toHaveBeenCalledWith({ id: 1 });
    });

    it('debe devolver null cuando no existe', async () => {
      orm.findOneBy.mockResolvedValue(null);

      await expect(repository.findById(99)).resolves.toBeNull();
    });
  });

  describe('remove', () => {
    it('debe eliminar la planta cuando tiene id', async () => {
      orm.delete.mockResolvedValue({ affected: 1 });

      await repository.remove(crearDominio(7));

      expect(orm.delete).toHaveBeenCalledWith(7);
    });

    it('no debe eliminar cuando la planta no tiene id', async () => {
      await repository.remove(crearDominio(null));

      expect(orm.delete).not.toHaveBeenCalled();
    });
  });
});
