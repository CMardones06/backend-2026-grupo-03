import { UsuarioRepository } from './usuario.repository';
import { Usuario } from '../schemas/entities/usuario.entity';
import { UsuarioDomain } from '../domain/usuario.domain';

describe('UsuarioRepository', () => {
  let repository: UsuarioRepository;
  let orm: {
    findAndCount: jest.Mock;
    findOneBy: jest.Mock;
    findOne: jest.Mock;
    save: jest.Mock;
    increment: jest.Mock;
    delete: jest.Mock;
  };

  const crearEntidad = (datos: Partial<Usuario> = {}): Usuario =>
    ({
      id: 1,
      nombre: 'Usuario Prueba',
      email: 'usuario@ejemplo.com',
      rol: 'user',
      activo: true,
      password_hash: 'hash-prueba',
      token_version: 1,
      plantas: [],
      ...datos,
    }) as Usuario;

  const crearDominio = (id: number | null = 1) =>
    new UsuarioDomain(
      id,
      'Usuario Prueba',
      'usuario@ejemplo.com',
      'user',
      true,
      'hash-prueba',
      1,
      [],
    );

  beforeEach(() => {
    orm = {
      findAndCount: jest.fn(),
      findOneBy: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
      increment: jest.fn(),
      delete: jest.fn(),
    };

    repository = new UsuarioRepository(orm as any);
  });

  describe('findAll', () => {
    it('debe listar usuarios sin filtros y ordenar por id ascendente', async () => {
      orm.findAndCount.mockResolvedValue([[crearEntidad()], 1]);

      const [usuarios, total] = await repository.findAll({
        ordenar_por: 'id',
        direccion: 'asc',
        pagina: 1,
        limite: 10,
      });

      expect(total).toBe(1);
      expect(usuarios).toHaveLength(1);
      expect(usuarios[0]).toBeInstanceOf(UsuarioDomain);
      expect(orm.findAndCount).toHaveBeenCalledWith({
        where: {},
        order: { id: 'ASC' },
        skip: 0,
        take: 10,
      });
    });

    it('debe aplicar búsqueda, rol, estado y orden descendente', async () => {
      orm.findAndCount.mockResolvedValue([[crearEntidad()], 1]);

      await repository.findAll({
        busqueda: 'maria',
        rol: 'admin',
        activo: false,
        ordenar_por: 'nombre',
        direccion: 'DESC',
        pagina: 2,
        limite: 5,
      });

      const opciones = orm.findAndCount.mock.calls[0][0];

      expect(opciones.where).toHaveLength(2);
      expect(opciones.where[0]).toMatchObject({
        rol: 'admin',
        activo: false,
      });
      expect(opciones.order).toEqual({
        nombre: 'DESC',
        id: 'ASC',
      });
      expect(opciones.skip).toBe(5);
      expect(opciones.take).toBe(5);
    });

    it('debe usar ASC cuando la dirección no es DESC', async () => {
      orm.findAndCount.mockResolvedValue([[], 0]);

      await repository.findAll({
        ordenar_por: 'email',
        direccion: 'asc',
        pagina: 1,
        limite: 10,
      });

      expect(orm.findAndCount.mock.calls[0][0].order).toEqual({
        email: 'ASC',
        id: 'ASC',
      });
    });
  });

  describe('findById', () => {
    it('debe devolver el usuario encontrado', async () => {
      orm.findOneBy.mockResolvedValue(crearEntidad());

      const resultado = await repository.findById(1);

      expect(resultado).toBeInstanceOf(UsuarioDomain);
      expect(resultado?.id).toBe(1);
      expect(orm.findOneBy).toHaveBeenCalledWith({ id: 1 });
    });

    it('debe devolver null cuando no existe', async () => {
      orm.findOneBy.mockResolvedValue(null);

      await expect(repository.findById(99)).resolves.toBeNull();
    });
  });

  describe('findByIdWithRelations', () => {
    it('debe buscar incluyendo las plantas relacionadas', async () => {
      orm.findOne.mockResolvedValue(crearEntidad({ plantas: [{ id: 10 }] }));

      const resultado = await repository.findByIdWithRelations(1);

      expect(resultado?.plantas).toEqual([{ id: 10 }]);
      expect(orm.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        relations: { plantas: true },
      });
    });

    it('debe devolver null cuando no encuentra el usuario', async () => {
      orm.findOne.mockResolvedValue(null);

      await expect(repository.findByIdWithRelations(99)).resolves.toBeNull();
    });
  });

  describe('findByEmail', () => {
    it('debe normalizar el correo antes de buscar', async () => {
      orm.findOneBy.mockResolvedValue(crearEntidad());

      const resultado = await repository.findByEmail('  USUARIO@EJEMPLO.COM  ');

      expect(resultado?.email).toBe('usuario@ejemplo.com');
      expect(orm.findOneBy).toHaveBeenCalledWith({
        email: 'usuario@ejemplo.com',
      });
    });

    it('debe devolver null si el correo no existe', async () => {
      orm.findOneBy.mockResolvedValue(null);

      await expect(
        repository.findByEmail('desconocido@ejemplo.com'),
      ).resolves.toBeNull();
    });
  });

  describe('save', () => {
    it('debe guardar el usuario y devolverlo con sus relaciones', async () => {
      orm.save.mockResolvedValue(crearEntidad());
      orm.findOne.mockResolvedValue(crearEntidad({ plantas: [{ id: 5 }] }));

      const resultado = await repository.save(crearDominio());

      expect(orm.save).toHaveBeenCalled();
      expect(resultado.id).toBe(1);
      expect(resultado.plantas).toEqual([{ id: 5 }]);
    });

    it('debe devolver la entidad guardada si no puede recuperar las relaciones', async () => {
      orm.save.mockResolvedValue(crearEntidad());
      orm.findOne.mockResolvedValue(null);

      const resultado = await repository.save(crearDominio());

      expect(resultado).toBeInstanceOf(UsuarioDomain);
      expect(resultado.id).toBe(1);
    });
  });

  describe('incrementTokenVersion', () => {
    it('debe incrementar la versión del token del usuario', async () => {
      orm.increment.mockResolvedValue({ affected: 1 });

      await repository.incrementTokenVersion(7);

      expect(orm.increment).toHaveBeenCalledWith({ id: 7 }, 'token_version', 1);
    });
  });

  describe('updatePasswordAndInvalidateSessions', () => {
    it('debe actualizar la contraseña e incrementar token_version', async () => {
      orm.findOneBy.mockResolvedValue(crearEntidad());
      orm.save.mockImplementation(async (datos) => ({
        ...crearEntidad(),
        ...datos,
      }));
      orm.findOne.mockResolvedValue(crearEntidad());

      await repository.updatePasswordAndInvalidateSessions(1, 'nuevo-hash');

      expect(orm.findOneBy).toHaveBeenCalledWith({ id: 1 });
      expect(orm.save).toHaveBeenCalledWith(
        expect.objectContaining({
          password_hash: 'nuevo-hash',
          token_version: 2,
        }),
      );
    });

    it('no debe guardar si el usuario no existe', async () => {
      orm.findOneBy.mockResolvedValue(null);

      await repository.updatePasswordAndInvalidateSessions(99, 'nuevo-hash');

      expect(orm.save).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('debe eliminar el usuario cuando tiene id', async () => {
      orm.delete.mockResolvedValue({ affected: 1 });

      await repository.remove(crearDominio(5));

      expect(orm.delete).toHaveBeenCalledWith(5);
    });

    it('no debe eliminar cuando el usuario no tiene id', async () => {
      await repository.remove(crearDominio(null));

      expect(orm.delete).not.toHaveBeenCalled();
    });
  });
});
