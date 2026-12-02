import { UsuarioMapper } from './usuario.mapper';
import { UsuarioDomain, RolUsuario } from '../domain/usuario.domain';

describe('UsuarioMapper', () => {
  describe('toDomain', () => {
    it('debe convertir una entidad con todos sus campos', () => {
      const plantas = [{ id: 1 }];

      const resultado = UsuarioMapper.toDomain({
        id: 1,
        nombre: 'Usuario',
        email: 'USUARIO@EXAMPLE.COM',
        rol: RolUsuario.ADMIN,
        activo: true,
        password_hash: 'hash',
        token_version: 3,
        plantas,
      } as any);

      expect(resultado).toBeInstanceOf(UsuarioDomain);
      expect(resultado.id).toBe(1);
      expect(resultado.password_hash).toBe('hash');
      expect(resultado.token_version).toBe(3);
      expect(resultado.plantas).toBe(plantas);
    });

    it('debe usar valores por defecto cuando los campos son nulos o ausentes', () => {
      const resultado = UsuarioMapper.toDomain({
        id: 2,
        nombre: 'Usuario',
        email: 'usuario@example.com',
        rol: RolUsuario.USER,
        activo: true,
        password_hash: null,
        token_version: null,
        plantas: null,
      } as any);

      expect(resultado.password_hash).toBeNull();
      expect(resultado.token_version).toBe(1);
      expect(resultado.plantas).toEqual([]);
    });
  });

  describe('toPersistence', () => {
    it('debe convertir el dominio y normalizar el correo', () => {
      const domain = new UsuarioDomain(
        5,
        'Usuario',
        ' USUARIO@EXAMPLE.COM ',
        RolUsuario.ADMIN,
        true,
        'hash',
        2,
      );

      expect(UsuarioMapper.toPersistence(domain)).toEqual({
        id: 5,
        nombre: 'Usuario',
        email: 'usuario@example.com',
        rol: RolUsuario.ADMIN,
        activo: true,
        password_hash: 'hash',
        token_version: 2,
      });
    });

    it('no debe incluir el id cuando es nulo', () => {
      const domain = new UsuarioDomain(
        null,
        'Usuario',
        'usuario@example.com',
        RolUsuario.USER,
        true,
        null,
        1,
      );

      const resultado = UsuarioMapper.toPersistence(domain);

      expect(resultado).not.toHaveProperty('id');
      expect(resultado.password_hash).toBeUndefined();
    });
  });

  describe('toResponse y toDetailResponse', () => {
    it('debe devolver los campos públicos sin exponer la contraseña', () => {
      const domain = new UsuarioDomain(
        1,
        'Usuario',
        'usuario@example.com',
        RolUsuario.USER,
        true,
        'secreto',
        1,
      );

      const resultado = UsuarioMapper.toResponse(domain);

      expect(resultado).toEqual({
        id: 1,
        nombre: 'Usuario',
        email: 'usuario@example.com',
        rol: RolUsuario.USER,
        activo: true,
      });
      expect(resultado).not.toHaveProperty('password_hash');
    });

    it('debe incluir las plantas en el detalle', () => {
      const plantas = [{ id: 1 }];
      const domain = new UsuarioDomain(
        1,
        'Usuario',
        'usuario@example.com',
        RolUsuario.USER,
        true,
        null,
        1,
        plantas,
      );

      expect(UsuarioMapper.toDetailResponse(domain).plantas).toBe(plantas);
    });

    it('debe usar una lista vacía si las plantas son nulas', () => {
      const domain = new UsuarioDomain(
        1,
        'Usuario',
        'usuario@example.com',
        RolUsuario.USER,
        true,
        null,
        1,
        null as any,
      );

      expect(UsuarioMapper.toDetailResponse(domain).plantas).toEqual([]);
    });
  });
});
