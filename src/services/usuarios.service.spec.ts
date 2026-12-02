import { ConflictException, NotFoundException } from '@nestjs/common';
import { UsuariosService } from './usuarios.service';
import { UsuarioRepository } from '../repositories/usuario.repository';
import { UsuarioDomain, RolUsuario } from '../domain/usuario.domain';

describe('UsuariosService', () => {
  let service: UsuariosService;
  let repository: jest.Mocked<UsuarioRepository>;

  const crearUsuario = (
    id = 1,
    nombre = 'María Pérez',
    email = 'maria@example.com',
    rol: string = RolUsuario.USER,
    activo = true,
    plantas: any[] = [],
  ) =>
    new UsuarioDomain(
      id,
      nombre,
      email,
      rol,
      activo,
      'hash-secreto',
      1,
      plantas,
    );

  beforeEach(() => {
    repository = {
      findByEmail: jest.fn(),
      findAll: jest.fn(),
      findByIdWithRelations: jest.fn(),
      save: jest.fn(),
      remove: jest.fn(),
    } as unknown as jest.Mocked<UsuarioRepository>;

    service = new UsuariosService(repository);
  });

  describe('crear', () => {
    it('debe crear un usuario normalizando el correo y aplicando valores por defecto', async () => {
      const guardado = crearUsuario(1, 'María Pérez', 'maria@example.com');

      repository.findByEmail.mockResolvedValue(null);
      repository.save.mockResolvedValue(guardado);

      const resultado = await service.crear({
        nombre: 'María Pérez',
        email: '  MARIA@EXAMPLE.COM  ',
      } as any);

      expect(repository.findByEmail).toHaveBeenCalledWith('maria@example.com');
      expect(repository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          nombre: 'María Pérez',
          email: 'maria@example.com',
          rol: RolUsuario.USER,
          activo: true,
        }),
      );
      expect(resultado).toEqual({
        id: 1,
        nombre: 'María Pérez',
        email: 'maria@example.com',
        rol: RolUsuario.USER,
        activo: true,
      });
      expect(resultado).not.toHaveProperty('password_hash');
    });

    it('debe conservar el rol y estado indicados al crear', async () => {
      repository.findByEmail.mockResolvedValue(null);
      repository.save.mockResolvedValue(
        crearUsuario(
          2,
          'Ana López',
          'ana@example.com',
          RolUsuario.ADMIN,
          false,
        ),
      );

      const resultado = await service.crear({
        nombre: 'Ana López',
        email: 'ana@example.com',
        rol: RolUsuario.ADMIN,
        activo: false,
      } as any);

      expect(resultado.rol).toBe(RolUsuario.ADMIN);
      expect(resultado.activo).toBe(false);
    });

    it('debe rechazar un correo que ya existe', async () => {
      repository.findByEmail.mockResolvedValue(crearUsuario());

      await expect(
        service.crear({
          nombre: 'Otro Usuario',
          email: 'maria@example.com',
        } as any),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(repository.save).not.toHaveBeenCalled();
    });
  });

  describe('obtenerTodos', () => {
    it('debe devolver usuarios y calcular la paginación', async () => {
      repository.findAll.mockResolvedValue([
        [crearUsuario(1), crearUsuario(2, 'Ana López', 'ana@example.com')],
        25,
      ]);

      const resultado = await service.obtenerTodos({
        pagina: 2,
        limite: 10,
      } as any);

      expect(repository.findAll).toHaveBeenCalledWith({
        busqueda: undefined,
        rol: undefined,
        activo: undefined,
        ordenar_por: 'id',
        direccion: 'ASC',
        pagina: 2,
        limite: 10,
      });

      expect(resultado.total).toBe(25);
      expect(resultado.pagina).toBe(2);
      expect(resultado.limite).toBe(10);
      expect(resultado.total_paginas).toBe(3);
      expect(resultado.items).toHaveLength(2);
    });

    it('debe aplicar valores de paginación por defecto', async () => {
      repository.findAll.mockResolvedValue([[crearUsuario()], 1]);

      const resultado = await service.obtenerTodos({} as any);

      expect(repository.findAll).toHaveBeenCalledWith({
        busqueda: undefined,
        rol: undefined,
        activo: undefined,
        ordenar_por: 'id',
        direccion: 'ASC',
        pagina: 1,
        limite: 10,
      });

      expect(resultado.pagina).toBe(1);
      expect(resultado.limite).toBe(10);
      expect(resultado.total_paginas).toBe(1);
    });

    it('debe devolver cero páginas cuando no hay usuarios', async () => {
      repository.findAll.mockResolvedValue([[], 0]);

      const resultado = await service.obtenerTodos({} as any);

      expect(resultado.items).toEqual([]);
      expect(resultado.total_paginas).toBe(0);
    });
  });

  describe('obtenerPorId', () => {
    it('debe devolver el detalle de un usuario', async () => {
      const usuario = crearUsuario(5);
      repository.findByIdWithRelations.mockResolvedValue(usuario);

      const resultado = await service.obtenerPorId(5);

      expect(repository.findByIdWithRelations).toHaveBeenCalledWith(5);
      expect(resultado.id).toBe(5);
      expect(resultado.plantas).toEqual([]);
      expect(resultado).not.toHaveProperty('password_hash');
    });

    it('debe rechazar cuando el usuario no existe', async () => {
      repository.findByIdWithRelations.mockResolvedValue(null);

      await expect(service.obtenerPorId(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('actualizar', () => {
    it('debe actualizar los datos de un usuario', async () => {
      const usuario = crearUsuario(1);
      repository.findByIdWithRelations.mockResolvedValue(usuario);
      repository.save.mockImplementation(async (u) => u);

      const resultado = await service.actualizar(1, {
        nombre: 'Nombre Actualizado',
        email: ' NUEVO@EXAMPLE.COM ',
        rol: RolUsuario.ADMIN,
        activo: false,
      });

      expect(repository.findByEmail).toHaveBeenCalledWith('nuevo@example.com');
      expect(repository.save).toHaveBeenCalled();
      expect(resultado.nombre).toBe('Nombre Actualizado');
      expect(resultado.email).toBe('nuevo@example.com');
      expect(resultado.rol).toBe(RolUsuario.ADMIN);
      expect(resultado.activo).toBe(false);
    });

    it('debe permitir conservar el mismo correo del usuario', async () => {
      const usuario = crearUsuario(1);
      repository.findByIdWithRelations.mockResolvedValue(usuario);
      repository.findByEmail.mockResolvedValue(usuario);
      repository.save.mockImplementation(async (u) => u);

      const resultado = await service.actualizar(1, {
        email: 'MARIA@EXAMPLE.COM',
      });

      expect(resultado.email).toBe('maria@example.com');
      expect(repository.save).toHaveBeenCalled();
    });

    it('debe rechazar un correo utilizado por otro usuario', async () => {
      repository.findByIdWithRelations.mockResolvedValue(crearUsuario(1));
      repository.findByEmail.mockResolvedValue(
        crearUsuario(2, 'Ana López', 'ana@example.com'),
      );

      await expect(
        service.actualizar(1, { email: 'ana@example.com' }),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(repository.save).not.toHaveBeenCalled();
    });

    it('debe rechazar cuando el usuario no existe', async () => {
      repository.findByIdWithRelations.mockResolvedValue(null);

      await expect(
        service.actualizar(99, { nombre: 'Nuevo Nombre' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('eliminar', () => {
    it('debe eliminar un usuario existente', async () => {
      const usuario = crearUsuario(7);
      repository.findByIdWithRelations.mockResolvedValue(usuario);
      repository.remove.mockResolvedValue(undefined);

      const resultado = await service.eliminar(7);

      expect(repository.findByIdWithRelations).toHaveBeenCalledWith(7);
      expect(repository.remove).toHaveBeenCalledWith(usuario);
      expect(resultado.message).toContain('7');
    });

    it('debe rechazar cuando el usuario no existe', async () => {
      repository.findByIdWithRelations.mockResolvedValue(null);

      await expect(service.eliminar(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(repository.remove).not.toHaveBeenCalled();
    });
  });
});
